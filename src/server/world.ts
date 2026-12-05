import { createHash, randomBytes } from "node:crypto";
import {
  APU_CENTER,
  APU_RADIUS_KM,
  LatLng,
  areaKm2,
  centroid,
  distanceKm,
  isInside,
} from "@/data/apuPlayArea";
import {
  CaptureResult,
  LiveEvent,
  LiveMessage,
  LiveRun,
  LiveRunner,
  LiveTerritory,
  MAX_ROUTE_POINTS,
  NAME_RULE,
  TimedPoint,
  WorldSnapshot,
} from "@/lib/liveTypes";
import { getDb, transaction } from "./db";
import { publish } from "./live";

/** A problem with the request that the runner should see. */
export class InputError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

/** Rules a loop must pass before it can capture territory. */
const CAPTURE = {
  /** The loop's ends must be this close (the phone closes loops at 30 m). */
  closeM: 40,
  minLengthM: 200,
  minAreaKm2: 0.002,
  maxAreaKm2: 3,
  maxPoints: 5000,
  /** Faster than this on average isn't running (7 m/s ≈ 2:23 per km). */
  maxSpeedMps: 7,
  minSeconds: 30,
  /** A loop must be uploaded within this long of finishing it. */
  maxAgeMs: 10 * 60 * 1000,
  /** Shortest gap between two captures by the same runner. */
  cooldownMs: 15 * 1000,
};

/** Demo laps may capture only when this is set (local testing, never production). */
const DEMO_CAPTURES = process.env.NEXT_PUBLIC_PAOLA_DEMO_CAPTURES === "1";

const RUNNER_COLORS = [
  "#00C2A8", "#818CF8", "#EC4899", "#22C55E", "#06B6D4",
  "#A855F7", "#EAB308", "#EF4444", "#3B82F6", "#84CC16",
];

const SNAPSHOT_EVENTS = 30;
const SNAPSHOT_RUNS = 500;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const newId = (prefix: string) => `${prefix}_${randomBytes(9).toString("base64url")}`;
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// ---- Row mapping -----------------------------------------------------------

type Row = Record<string, unknown>;

const toRunner = (r: Row): LiveRunner => ({
  id: String(r.id),
  name: String(r.name),
  color: String(r.color),
  joinedAt: Number(r.joined_at),
});

const toTerritory = (r: Row): LiveTerritory => ({
  id: String(r.id),
  name: String(r.name),
  ownerId: String(r.owner_id),
  path: JSON.parse(String(r.path)) as LatLng[],
  capturedAt: Number(r.captured_at),
});

const toEvent = (r: Row): LiveEvent => ({
  id: String(r.id),
  actorId: String(r.actor_id),
  targetId: r.target_id == null ? null : String(r.target_id),
  territoryName: String(r.territory_name),
  action: String(r.action) as LiveEvent["action"],
  pointsDelta: Number(r.points),
  at: Number(r.at),
});

const toRun = (r: Row): LiveRun => ({
  id: String(r.id),
  runnerId: String(r.runner_id),
  distanceKm: Number(r.distance_km),
  seconds: Number(r.seconds),
  endedAt: Number(r.ended_at),
  captured: JSON.parse(String(r.captured)) as string[],
  route: JSON.parse(String(r.route)) as LatLng[],
});

// ---- Reading -----------------------------------------------------------------

export function getSnapshot(): WorldSnapshot {
  const db = getDb();
  return {
    runners: db.prepare("SELECT * FROM runners ORDER BY joined_at").all().map(toRunner),
    territories: db.prepare("SELECT * FROM territories").all().map(toTerritory),
    events: db
      .prepare("SELECT * FROM capture_events ORDER BY at DESC LIMIT ?")
      .all(SNAPSHOT_EVENTS)
      .map(toEvent),
    runs: db
      .prepare("SELECT * FROM runs WHERE ended_at >= ? ORDER BY ended_at DESC LIMIT ?")
      .all(Date.now() - WEEK_MS, SNAPSHOT_RUNS)
      .map(toRun),
  };
}

export function getRunner(id: string): LiveRunner | null {
  const row = getDb().prepare("SELECT * FROM runners WHERE id = ?").get(id);
  return row ? toRunner(row) : null;
}

export function runnerIdForToken(token: string): string | null {
  const row = getDb().prepare("SELECT id FROM runners WHERE token_hash = ?").get(hashToken(token));
  return row ? String(row.id) : null;
}

// ---- Joining -----------------------------------------------------------------

export function joinRunner(rawName: unknown): { runner: LiveRunner; token: string } {
  const name = typeof rawName === "string" ? rawName.trim().replace(/\s+/g, " ") : "";
  if (!NAME_RULE.test(name)) {
    throw new InputError("Use 2–24 letters or numbers (spaces, dots and dashes are fine).");
  }
  const db = getDb();
  const count = Number(db.prepare("SELECT COUNT(*) AS n FROM runners").get()?.n ?? 0);
  const runner: LiveRunner = {
    id: newId("r"),
    name,
    color: RUNNER_COLORS[count % RUNNER_COLORS.length],
    joinedAt: Date.now(),
  };
  const token = newToken();
  try {
    db.prepare(
      "INSERT INTO runners (id, name, name_key, color, token_hash, joined_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(runner.id, name, name.toLowerCase(), runner.color, hashToken(token), runner.joinedAt);
  } catch (err) {
    if (String(err).includes("UNIQUE")) throw new InputError("That name is taken. Try another.");
    throw err;
  }
  publish([{ type: "runner", data: runner }]);
  return { runner, token };
}

// ---- Capturing ---------------------------------------------------------------

function parseLoop(raw: unknown): TimedPoint[] {
  if (!Array.isArray(raw) || raw.length < 4 || raw.length > CAPTURE.maxPoints) {
    throw new InputError("That loop has too few or too many points.");
  }
  return raw.map((p) => {
    const { lat, lng, t } = (p ?? {}) as Record<string, unknown>;
    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      typeof t !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !Number.isFinite(t)
    ) {
      throw new InputError("That loop has a bad point.");
    }
    return { lat, lng, t };
  });
}

/** Checks that a loop is real running inside the play area. Returns its path and area. */
function checkLoop(loop: TimedPoint[], demo: boolean): { path: LatLng[]; area: number } {
  const path = loop.map(({ lat, lng }) => ({ lat, lng }));
  if (path.some((p) => distanceKm(p, APU_CENTER) > APU_RADIUS_KM + 0.05)) {
    throw new InputError(`Loops must stay within ${APU_RADIUS_KM} km of APU.`);
  }
  let lengthM = 0;
  for (let i = 1; i < path.length; i++) lengthM += distanceKm(path[i - 1], path[i]) * 1000;
  if (distanceKm(path[0], path[path.length - 1]) * 1000 > CAPTURE.closeM) {
    throw new InputError("That loop isn't closed.");
  }
  if (lengthM < CAPTURE.minLengthM) throw new InputError("Run a longer loop to claim an area.");
  const area = areaKm2(path);
  if (area < CAPTURE.minAreaKm2) throw new InputError("That loop is too small to claim.");
  if (area > CAPTURE.maxAreaKm2) throw new InputError("That loop is too big to claim in one go.");

  if (demo) {
    if (!DEMO_CAPTURES) throw new InputError("Demo laps don't capture territory.");
    return { path, area };
  }
  for (let i = 1; i < loop.length; i++) {
    if (loop[i].t < loop[i - 1].t) throw new InputError("That loop's times are out of order.");
  }
  const now = Date.now();
  const end = loop[loop.length - 1].t;
  if (end > now + 60_000 || now - end > CAPTURE.maxAgeMs) {
    throw new InputError("That loop is too old. Check your phone's clock.");
  }
  const seconds = (end - loop[0].t) / 1000;
  if (seconds < CAPTURE.minSeconds || lengthM / seconds > CAPTURE.maxSpeedMps) {
    throw new InputError("That was faster than running pace, so it wasn't counted.");
  }
  return { path, area };
}

/**
 * Applies a closed loop: it takes every rival territory whose centre lies
 * inside it, or defends your own, or else becomes a new territory.
 */
export function captureLoop(runnerId: string, rawLoop: unknown, demo: boolean): CaptureResult {
  const { path, area } = checkLoop(parseLoop(rawLoop), demo);
  const messages: LiveMessage[] = [];

  const result = transaction((): CaptureResult => {
    const db = getDb();
    const runner = db.prepare("SELECT name FROM runners WHERE id = ?").get(runnerId);
    if (!runner) throw new InputError("Pick a runner name first.", 401);
    const now = Date.now();
    const last = db.prepare("SELECT MAX(at) AS at FROM capture_events WHERE actor_id = ?").get(runnerId);
    if (last?.at != null && now - Number(last.at) < CAPTURE.cooldownMs) {
      throw new InputError("One capture every 15 seconds. Keep running!", 429);
    }

    const addEvent = (
      action: LiveEvent["action"],
      territory: { id: string; name: string },
      targetId: string | null,
      points: number
    ) => {
      const event: LiveEvent = {
        id: newId("e"),
        actorId: runnerId,
        targetId,
        territoryName: territory.name,
        action,
        pointsDelta: points,
        at: now,
      };
      db.prepare(
        "INSERT INTO capture_events (id, actor_id, target_id, territory_id, territory_name, action, points, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).run(event.id, runnerId, targetId, territory.id, territory.name, action, points, now);
      messages.push({ type: "event", data: event });
    };

    const all = db.prepare("SELECT * FROM territories").all().map(toTerritory);
    const inside = all.filter((t) => isInside(centroid(t.path), path));
    const stolen = inside.filter((t) => t.ownerId !== runnerId);

    if (stolen.length > 0) {
      const changed: LiveTerritory[] = [];
      for (const t of stolen) {
        db.prepare("UPDATE territories SET owner_id = ?, captured_at = ? WHERE id = ?").run(runnerId, now, t.id);
        addEvent("stole", t, t.ownerId, Math.round(areaKm2(t.path) * 1000));
        changed.push({ ...t, ownerId: runnerId, capturedAt: now });
      }
      messages.unshift({ type: "territories", data: changed });
      const first = stolen[0];
      const from = db.prepare("SELECT name FROM runners WHERE id = ?").get(first.ownerId);
      return {
        kind: "stole",
        territoryId: first.id,
        territoryName: first.name,
        fromName: from ? String(from.name).split(" ")[0] : null,
        areaKm2: changed.reduce((sum, t) => sum + areaKm2(t.path), 0),
      };
    }

    if (inside.length > 0) {
      addEvent("defended", inside[0], null, 0);
      return {
        kind: "defended",
        territoryId: inside[0].id,
        territoryName: inside[0].name,
        fromName: null,
        areaKm2: areaKm2(inside[0].path),
      };
    }

    const made = Number(
      db
        .prepare("SELECT COUNT(*) AS n FROM capture_events WHERE actor_id = ? AND action = 'captured'")
        .get(runnerId)?.n ?? 0
    );
    const territory: LiveTerritory = {
      id: newId("t"),
      name: `${String(runner.name).split(" ")[0]}'s Territory ${made + 1}`,
      ownerId: runnerId,
      path,
      capturedAt: now,
    };
    db.prepare(
      "INSERT INTO territories (id, name, owner_id, path, captured_at) VALUES (?, ?, ?, ?, ?)"
    ).run(territory.id, territory.name, runnerId, JSON.stringify(path), now);
    messages.push({ type: "territories", data: [territory] });
    addEvent("captured", territory, null, Math.round(area * 1000));
    return {
      kind: "new",
      territoryId: territory.id,
      territoryName: territory.name,
      fromName: null,
      areaKm2: area,
    };
  });

  publish(messages);
  return result;
}

// ---- Runs --------------------------------------------------------------------

export function recordRun(runnerId: string, body: Record<string, unknown>): LiveRun {
  const { distanceKm: km, seconds: sec, captured: rawCaptured, route: rawRoute } = body;
  if (typeof km !== "number" || !Number.isFinite(km) || km < 0 || km > 100) {
    throw new InputError("Bad run distance.");
  }
  if (typeof sec !== "number" || !Number.isFinite(sec) || sec < 1 || sec > 6 * 3600) {
    throw new InputError("Bad run time.");
  }
  if (km > 0.2 && sec / km < 150) {
    throw new InputError("That was faster than running pace, so it wasn't saved.");
  }
  const captured = Array.isArray(rawCaptured)
    ? rawCaptured.filter((c): c is string => typeof c === "string").slice(0, 20).map((c) => c.slice(0, 60))
    : [];
  const route: LatLng[] = Array.isArray(rawRoute)
    ? rawRoute
        .slice(0, MAX_ROUTE_POINTS)
        .map((p) => p as Record<string, unknown>)
        .filter((p) => typeof p?.lat === "number" && typeof p?.lng === "number")
        .map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }))
    : [];

  const db = getDb();
  if (!db.prepare("SELECT 1 FROM runners WHERE id = ?").get(runnerId)) {
    throw new InputError("Pick a runner name first.", 401);
  }
  const run: LiveRun = {
    id: newId("run"),
    runnerId,
    distanceKm: Math.round(km * 100) / 100,
    seconds: Math.round(sec),
    endedAt: Date.now(),
    captured,
    route,
  };
  db.prepare(
    "INSERT INTO runs (id, runner_id, distance_km, seconds, ended_at, captured, route) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(run.id, runnerId, run.distanceKm, run.seconds, run.endedAt, JSON.stringify(captured), JSON.stringify(route));
  publish([{ type: "run", data: run }]);
  return run;
}
