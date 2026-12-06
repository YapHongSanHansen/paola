import { useId } from "react";
import type { LatLng } from "@/data/apuPlayArea";
import { cn } from "@/lib/utils";

const W = 320;
const H = 180;
const PAD = 18;

/** Fits a lat/lng route into the box, keeping its true shape (longitude shrinks with latitude). */
function project(route: LatLng[], width: number, height: number): [number, number][] {
  const lngScale = Math.cos((route[0].lat * Math.PI) / 180);
  const xs = route.map((p) => p.lng * lngScale);
  const ys = route.map((p) => -p.lat);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1e-6;
  const spanY = Math.max(...ys) - minY || 1e-6;
  const scale = Math.min((width - 2 * PAD) / spanX, (height - 2 * PAD) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  return xs.map((x, i) => [offX + (x - minX) * scale, offY + (ys[i] - minY) * scale]);
}

/**
 * A Strava-style route preview: the run drawn to scale on a quiet map-like
 * background, with start and finish markers.
 */
export function RouteMap({
  route,
  fallbackPath,
  color,
  className,
  height = H,
  fillArea = false,
}: {
  route?: LatLng[];
  /** SVG path in a 105 × 72 box, used for old mock runs with no GPS route. */
  fallbackPath?: string;
  color: string;
  className?: string;
  height?: number;
  /** Shade the area inside the loop: the territory this run captured. */
  fillArea?: boolean;
}) {
  const gridId = useId();
  const points = route && route.length > 1 ? project(route, W, height) : null;
  const d = points?.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const start = points?.[0];
  const end = points?.[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className={cn("block w-full bg-[#eef1ec]", className)}
      role="img"
      aria-label="Route map"
    >
      <defs>
        <pattern id={gridId} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#dfe4dc" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={height} fill={`url(#${gridId})`} />
      {/* A few faint "roads" and a park so the preview reads as a map. */}
      <path d={`M0 ${height * 0.3} Q${W * 0.4} ${height * 0.18} ${W} ${height * 0.42}`} stroke="#ffffff" strokeWidth="7" fill="none" />
      <path d={`M${W * 0.68} 0 L${W * 0.58} ${height}`} stroke="#ffffff" strokeWidth="5" fill="none" />
      <ellipse cx={W * 0.16} cy={height * 0.78} rx="46" ry="26" fill="#d5e8cf" />

      {d ? (
        <>
          {fillArea && <path d={`${d} Z`} fill={color} fillOpacity={0.22} stroke="none" />}
          <path d={d} fill="none" stroke="#ffffff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
          <path d={d} fill="none" stroke={color} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
          {start && <circle cx={start[0]} cy={start[1]} r="5" fill="#16a34a" stroke="#fff" strokeWidth="2" />}
          {end && <circle cx={end[0]} cy={end[1]} r="5" fill="#dc2626" stroke="#fff" strokeWidth="2" />}
        </>
      ) : fallbackPath ? (
        <g transform={`translate(${(W - 105 * 2.2) / 2} ${(height - 72 * 2.2) / 2}) scale(2.2)`}>
          <path d={fallbackPath} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d={fallbackPath} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : null}
    </svg>
  );
}
