import { LatLng } from "@/data/apuPlayArea";
import { Territory } from "@/data/territories";
import type { LiveWorld } from "@/hooks/useLiveWorld";
import { MAX_ROUTE_POINTS } from "@/lib/liveTypes";
import { RunActivity, RunnerFriend, TurfEvent } from "@/types/paola";

/*
 * Turns the live server data into what the screens show. The runner on this
 * phone always appears with the id "you" and PaoLa orange.
 */

export const YOU = "you";
const YOU_COLOR = "#FC4C02";
const DAY_MS = 24 * 60 * 60 * 1000;
const FEED_RUNS = 30;

export function formatPace(seconds: number, km: number): string {
  if (km < 0.05) return "--:--";
  const perKm = Math.round(seconds / km);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")}`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "";
  const second = parts.length > 1 ? parts[parts.length - 1][0] : first[1];
  return `${first[0] ?? "?"}${second ?? ""}`.toUpperCase();
}

export function timeAgo(at: number, now: number): string {
  if (!now) return "";
  const min = Math.floor(Math.max(0, now - at) / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Keeps at most `max` evenly spaced points, always including the last one. */
export function thinRoute(route: LatLng[], max = MAX_ROUTE_POINTS): LatLng[] {
  if (route.length <= max) return route;
  const step = (route.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => route[Math.round(i * step)]);
}

/** An SVG path of the route that fits the feed's 105 × 72 thumbnail. */
export function routeSvgPath(route: LatLng[]): string {
  if (route.length < 2) return "";
  const kx = Math.cos((route[0].lat * Math.PI) / 180);
  const xs = route.map((p) => p.lng * kx);
  const ys = route.map((p) => p.lat);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 6;
  const scale = Math.min((105 - 2 * pad) / (maxX - minX || 1), (72 - 2 * pad) / (maxY - minY || 1));
  const offX = (105 - (maxX - minX) * scale) / 2;
  const offY = (72 - (maxY - minY) * scale) / 2;
  return xs
    .map((x, i) => {
      const px = offX + (x - minX) * scale;
      const py = 72 - (offY + (ys[i] - minY) * scale);
      return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}

/** Days in a row with a run, counting back from today (or yesterday). */
function streakDays(days: Set<number>, today: number): number {
  let day = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day--;
  }
  return streak;
}

export interface WorldView {
  territories: Territory[];
  runners: Record<string, RunnerFriend>;
  events: TurfEvent[];
  activities: RunActivity[];
}

export function buildView(world: LiveWorld, now: number, liked: Set<string>): WorldView {
  const ui = (id: string) => (id === world.meId ? YOU : id);
  // Calendar days in the phone's time zone, for streaks.
  const tz = now ? -new Date(now).getTimezoneOffset() * 60_000 : 0;
  const dayOf = (t: number) => Math.floor((t + tz) / DAY_MS);

  const stats = new Map<string, { km: number; sec: number; runs: number; days: Set<number> }>();
  for (const run of world.runs) {
    if (now && run.endedAt < now - 7 * DAY_MS) continue;
    const s = stats.get(run.runnerId) ?? { km: 0, sec: 0, runs: 0, days: new Set<number>() };
    s.km += run.distanceKm;
    s.sec += run.seconds;
    s.runs += 1;
    s.days.add(dayOf(run.endedAt));
    stats.set(run.runnerId, s);
  }

  const runners: Record<string, RunnerFriend> = {};
  for (const r of world.runners) {
    const s = stats.get(r.id);
    const id = ui(r.id);
    runners[id] = {
      id,
      name: r.name,
      handle: `@${r.name.toLowerCase().replace(/\s+/g, ".")}`,
      initials: initialsOf(r.name),
      color: id === YOU ? YOU_COLOR : r.color,
      weeklyKm: s?.km ?? 0,
      avgPace: s ? formatPace(s.sec, s.km) : "--:--",
      zonesOwned: world.territories.filter((t) => t.ownerId === r.id).length,
      streakDays: s ? streakDays(s.days, dayOf(now)) : 0,
      status: "online",
      recentAction: "",
      paceClub: s ? `${s.runs} ${s.runs === 1 ? "run" : "runs"} this week` : "No runs this week",
    };
  }

  const territories: Territory[] = world.territories.map((t) => ({
    id: t.id,
    name: t.name,
    ownerId: ui(t.ownerId),
    path: t.path,
  }));

  const events: TurfEvent[] = world.events
    .filter((e) => runners[ui(e.actorId)])
    .map((e) => ({
      id: e.id,
      actorId: ui(e.actorId),
      targetId: e.targetId ? ui(e.targetId) : undefined,
      zoneName: e.territoryName,
      action: e.action,
      timeAgo: timeAgo(e.at, now),
      pointsDelta: e.pointsDelta,
    }));

  const activities: RunActivity[] = world.runs
    .filter((r) => runners[ui(r.runnerId)])
    .slice(0, FEED_RUNS)
    .map((r) => ({
      id: r.id,
      runnerId: ui(r.runnerId),
      title: r.captured.length > 0 ? `Territory Run · ${r.captured[0]}` : "Run around APU",
      timeAgo: timeAgo(r.endedAt, now),
      distanceKm: r.distanceKm,
      durationMin: r.seconds / 60,
      paceStr: formatPace(r.seconds, r.distanceKm),
      elevationM: 0,
      avgHr: 0,
      splits: [],
      zonesCaptured: r.captured,
      routePath: routeSvgPath(r.route),
      route: r.route,
      kudos: liked.has(r.id) ? 1 : 0,
      kudosBy: [],
      comments: 0,
      likedByMe: liked.has(r.id),
      wellbeingTag: r.captured.length > 0 ? "Territory Run" : "Easy Run",
    }));

  return { territories, runners, events, activities };
}
