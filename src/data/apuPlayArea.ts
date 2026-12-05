export interface LatLng {
  lat: number;
  lng: number;
}

/** APU campus, Jalan Teknologi 5, Technology Park Malaysia (GPS from apu.edu.my). */
export const APU_CENTER: LatLng = { lat: 3.056069, lng: 101.700466 };

/** Play area: everything within this distance of APU. */
export const APU_RADIUS_KM = 5;

/**
 * The tilted 3D view is only used within this distance of APU. 3.5 km reaches
 * Pavilion Bukit Jalil (about 3.3 km west), the farthest 3D landmark.
 */
export const APU_3D_RADIUS_KM = 3.5;

const METERS_PER_DEG_LAT = 110_574;
const METERS_PER_DEG_LNG = 111_320 * Math.cos((APU_CENTER.lat * Math.PI) / 180);
const RADIUS_M = APU_RADIUS_KM * 1000;

/**
 * Smallest box around the play-area circle. Google Maps can only limit panning
 * to a rectangle, so the map is held to this box and the circle is drawn on top.
 */
export const APU_BOUNDS = {
  north: APU_CENTER.lat + RADIUS_M / METERS_PER_DEG_LAT,
  south: APU_CENTER.lat - RADIUS_M / METERS_PER_DEG_LAT,
  east: APU_CENTER.lng + RADIUS_M / METERS_PER_DEG_LNG,
  west: APU_CENTER.lng - RADIUS_M / METERS_PER_DEG_LNG,
};

/** Points on the play-area circle (counter-clockwise), for drawing its edge. */
export const APU_RADIUS_PATH: LatLng[] = Array.from({ length: 72 }, (_, i) => {
  const angle = (i / 72) * 2 * Math.PI;
  return {
    lat: APU_CENTER.lat + (Math.sin(angle) * RADIUS_M) / METERS_PER_DEG_LAT,
    lng: APU_CENTER.lng + (Math.cos(angle) * RADIUS_M) / METERS_PER_DEG_LNG,
  };
});

/** Straight-line distance between two points in km (haversine formula). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Flat x/y metres (east, north) relative to APU — accurate enough within a few km. */
export function toMeters(p: LatLng): [number, number] {
  return [
    (p.lng - APU_CENTER.lng) * METERS_PER_DEG_LNG,
    (p.lat - APU_CENTER.lat) * METERS_PER_DEG_LAT,
  ];
}

/** Area enclosed by a closed path, in km² (shoelace formula). */
export function areaKm2(path: LatLng[]): number {
  let twiceArea = 0;
  for (let i = 0; i < path.length; i++) {
    const [x1, y1] = toMeters(path[i]);
    const [x2, y2] = toMeters(path[(i + 1) % path.length]);
    twiceArea += x1 * y2 - x2 * y1;
  }
  return Math.abs(twiceArea) / 2 / 1_000_000;
}

/** Average of a path's points: a good-enough centre for small loops. */
export function centroid(path: LatLng[]): LatLng {
  const sum = path.reduce((s, p) => ({ lat: s.lat + p.lat, lng: s.lng + p.lng }), {
    lat: 0,
    lng: 0,
  });
  return { lat: sum.lat / path.length, lng: sum.lng / path.length };
}

/** Whether a point lies inside a closed path (ray casting). */
export function isInside(point: LatLng, path: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
    const a = path[i];
    const b = path[j];
    if (
      a.lat > point.lat !== b.lat > point.lat &&
      point.lng < ((b.lng - a.lng) * (point.lat - a.lat)) / (b.lat - a.lat) + a.lng
    ) {
      inside = !inside;
    }
  }
  return inside;
}
