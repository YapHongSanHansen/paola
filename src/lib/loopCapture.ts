import { LatLng, areaKm2, distanceKm } from "@/data/apuPlayArea";

/** Coming back within this distance of an earlier point closes a loop. */
const CLOSE_LOOP_M = 30;
/** Loops shorter than this are ignored (stops GPS jitter capturing tiny areas). */
const MIN_LOOP_LENGTH_M = 200;
/** Smallest area worth capturing, roughly 45 m × 45 m. */
const MIN_AREA_KM2 = 0.002;

const meters = (a: LatLng, b: LatLng) => distanceKm(a, b) * 1000;

/**
 * Checks whether the newest point of the trail closes a loop with an earlier
 * point (at or after `fromIndex`). Returns the loop's path, or null.
 */
export function findClosedLoop(trail: LatLng[], fromIndex: number): LatLng[] | null {
  const n = trail.length;
  if (n - fromIndex < 4) return null;
  const newest = trail[n - 1];
  let along = 0;
  for (let i = n - 2; i >= fromIndex; i--) {
    along += meters(trail[i], trail[i + 1]);
    if (along < MIN_LOOP_LENGTH_M) continue;
    if (meters(trail[i], newest) <= CLOSE_LOOP_M) {
      const loop = trail.slice(i, n);
      return areaKm2(loop) >= MIN_AREA_KM2 ? loop : null;
    }
  }
  return null;
}

/** Total length of a path in km. */
export function pathLengthKm(path: LatLng[]): number {
  let km = 0;
  for (let i = 1; i < path.length; i++) km += distanceKm(path[i - 1], path[i]);
  return km;
}

/** The point `distanceM` metres along a closed loop (wraps around after a full lap). */
export function pointAlongLoop(loop: LatLng[], distanceM: number): LatLng {
  const closed = [...loop, loop[0]];
  const lapM = pathLengthKm(closed) * 1000;
  let remaining = ((distanceM % lapM) + lapM) % lapM;
  for (let i = 1; i < closed.length; i++) {
    const seg = meters(closed[i - 1], closed[i]);
    if (remaining <= seg) {
      const t = seg === 0 ? 0 : remaining / seg;
      return {
        lat: closed[i - 1].lat + t * (closed[i].lat - closed[i - 1].lat),
        lng: closed[i - 1].lng + t * (closed[i].lng - closed[i - 1].lng),
      };
    }
    remaining -= seg;
  }
  return loop[0];
}
