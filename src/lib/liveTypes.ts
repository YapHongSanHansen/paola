import type { LatLng } from "@/data/apuPlayArea";

/*
 * Data shared by the server (stored in SQLite) and every open phone
 * (sent live over /api/live).
 */

export interface LiveRunner {
  id: string;
  name: string;
  color: string;
  joinedAt: number;
}

export interface LiveTerritory {
  id: string;
  name: string;
  ownerId: string;
  path: LatLng[];
  capturedAt: number;
}

export interface LiveEvent {
  id: string;
  actorId: string;
  targetId: string | null;
  territoryName: string;
  action: "captured" | "stole" | "defended";
  pointsDelta: number;
  at: number;
}

export interface LiveRun {
  id: string;
  runnerId: string;
  distanceKm: number;
  seconds: number;
  endedAt: number;
  captured: string[];
  route: LatLng[];
}

export interface WorldSnapshot {
  runners: LiveRunner[];
  territories: LiveTerritory[];
  /** Newest first. */
  events: LiveEvent[];
  /** Runs from the last 7 days, newest first. */
  runs: LiveRun[];
}

/** One update pushed to every open phone. */
export type LiveMessage =
  | { type: "runner"; data: LiveRunner }
  | { type: "territories"; data: LiveTerritory[] }
  | { type: "event"; data: LiveEvent }
  | { type: "run"; data: LiveRun };

/** A GPS point with the time it was recorded (ms since 1970). */
export interface TimedPoint extends LatLng {
  t: number;
}

export interface CaptureResult {
  kind: "stole" | "defended" | "new";
  territoryId: string;
  territoryName: string;
  /** Previous owner's name when the territory was stolen. */
  fromName: string | null;
  areaKm2: number;
}

export interface RunUpload {
  distanceKm: number;
  seconds: number;
  captured: string[];
  route: LatLng[];
}

/** Runner names: 2–24 letters, numbers, spaces, dots, dashes or apostrophes. */
export const NAME_RULE = /^[\p{L}\p{N}][\p{L}\p{N} .'_-]{1,23}$/u;

/** Most points kept in a run's saved route (enough for the feed thumbnail). */
export const MAX_ROUTE_POINTS = 200;
