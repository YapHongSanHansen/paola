"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { RotateCcw } from "lucide-react";
import type { LatLng } from "@/data/apuPlayArea";
import { formatSecPerKm, paceToSec } from "@/lib/runStats";
import { cn } from "@/lib/utils";

/*
 * Run Recap: a short motion sequence that replays a run's numbers.
 *
 *   0ms     pixel-grid wipe sweeps right → left and clears, revealing the card
 *   300ms   numbers roll up (ease-out) while the pin morphs into the territory
 *   2600ms  reverse wipe sweeps left → right as the card springs into a bar
 *
 * Only transform and opacity animate on the tiles and digits, so it holds
 * 60fps; the card's height is the one layout property, on a short spring.
 */

const COLS = 18;
const ROWS = 9;
const EXPANDED_H = 196;
const BAR_H = 64;
const COUNT_START = 300;
const COUNT_MS = 1100;
const HOLD_UNTIL = 2600;
const DONE_AT = 3300;
const MORPH_POINTS = 64;
const YELLOW = "#FFD60A";

type Phase = "bar" | "in" | "out";

// ---- shape morph -------------------------------------------------------

type Pt = [number, number];

/** Evenly re-spaces a closed polygon to `n` points so two shapes can be blended point by point. */
function resample(poly: Pt[], n: number): Pt[] {
  const closed = [...poly, poly[0]];
  const segs = closed.slice(1).map((p, i) => Math.hypot(p[0] - closed[i][0], p[1] - closed[i][1]));
  const total = segs.reduce((a, b) => a + b, 0) || 1;
  const out: Pt[] = [];
  let seg = 0;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (seg < segs.length - 1 && acc + segs[seg] < target) acc += segs[seg++];
    const t = segs[seg] ? (target - acc) / segs[seg] : 0;
    const a = closed[seg];
    const b = closed[seg + 1];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  // Start from the top-most point so both shapes line up and the morph doesn't twist.
  const top = out.reduce((best, p, i) => (p[1] < out[best][1] ? i : best), 0);
  return [...out.slice(top), ...out.slice(0, top)];
}

/** A map-pin silhouette in a 24 × 24 box. */
function pinShape(): Pt[] {
  const pts: Pt[] = [];
  for (let a = 140; a <= 400; a += 10) {
    const r = (a * Math.PI) / 180;
    pts.push([12 + 7.5 * Math.cos(r), 9.5 - 7.5 * Math.sin(r)]);
  }
  pts.push([12, 22.5]);
  return resample(pts, MORPH_POINTS);
}

/** The run's real shape, fitted into the same 24 × 24 box. */
function routeShape(route?: LatLng[]): Pt[] {
  if (!route || route.length < 3) return pinShape();
  const k = Math.cos((route[0].lat * Math.PI) / 180);
  const xs = route.map((p) => p.lng * k);
  const ys = route.map((p) => -p.lat);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY) || 1;
  const s = 20 / span;
  const ox = (24 - (Math.max(...xs) - minX) * s) / 2;
  const oy = (24 - (Math.max(...ys) - minY) * s) / 2;
  return resample(
    xs.map((x, i) => [ox + (x - minX) * s, oy + (ys[i] - minY) * s] as Pt),
    MORPH_POINTS
  );
}

const toPath = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join("L")}Z`;

// ---- easing -------------------------------------------------------------

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

// ---- rolling digits -----------------------------------------------------

/** Each digit is a 0–9 strip that slides into place, so changing numbers roll instead of flicker. */
function Roller({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("inline-flex tabular-nums", className)} aria-hidden>
      {text.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} className="relative inline-block h-[1em] w-[0.62em] overflow-hidden leading-none">
            <span
              className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-100 ease-out will-change-transform"
              style={{ transform: `translateY(-${Number(ch) * 10}%)` }}
            >
              {"0123456789".split("").map((d) => (
                <span key={d} className="h-[1em] text-center leading-none">
                  {d}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={i} className="leading-none">
            {ch}
          </span>
        )
      )}
    </span>
  );
}

// ---- pixel wipe ---------------------------------------------------------

/** Deterministic 0–1 noise so the mosaic looks random but never reshuffles between renders. */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function PixelWipe({ direction, runKey }: { direction: "rtl" | "ltr"; runKey: number }) {
  const tiles = useMemo(
    () =>
      Array.from({ length: COLS * ROWS }, (_, i) => {
        const col = i % COLS;
        const order = direction === "rtl" ? COLS - 1 - col : col;
        return {
          i,
          delay: order * 26 + noise(i) * 90,
          color: noise(i + 999) < 0.38 ? YELLOW : noise(i + 77) < 0.5 ? "#3a3a3c" : "#2c2c2e",
        };
      }),
    [direction]
  );
  return (
    <div
      key={runKey}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 grid gap-[2px] p-[2px]"
      style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}
    >
      {tiles.map((t) => (
        <span
          key={t.i}
          className="recap-tile"
          style={
            {
              backgroundColor: t.color,
              animationDelay: `${t.delay}ms`,
              boxShadow: t.color === YELLOW ? "0 0 10px rgba(255, 214, 10, 0.55)" : undefined,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

// ---- the card -----------------------------------------------------------

export function RunRecap({
  title,
  distanceKm,
  pace,
  capturedKm2,
  route,
  autoPlay = true,
  className,
  onOpen,
}: {
  title: string;
  distanceKm: number;
  /** "m:ss" per km. */
  pace: string;
  capturedKm2: number;
  route?: LatLng[];
  /** Play on mount (run page) or start as a bar (history list). */
  autoPlay?: boolean;
  className?: string;
  /** Optional: open the full run from the bar. */
  onOpen?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(autoPlay ? "in" : "bar");
  const [elapsed, setElapsed] = useState(autoPlay ? 0 : DONE_AT);
  const [runKey, setRunKey] = useState(0);
  const raf = useRef(0);
  const timers = useRef<number[]>([]);

  const from = useMemo(() => pinShape(), []);
  const to = useMemo(() => routeShape(route), [route]);
  const paceSec = paceToSec(pace) || 0;

  const play = useCallback(() => {
    cancelAnimationFrame(raf.current);
    timers.current.forEach(clearTimeout);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setElapsed(DONE_AT);
      setPhase("bar");
      return;
    }
    setRunKey((k) => k + 1);
    setPhase("in");
    setElapsed(0);
    const start = performance.now();
    const tick = (t: number) => {
      const e = t - start;
      setElapsed(e);
      if (e < COUNT_START + COUNT_MS) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    timers.current = [
      window.setTimeout(() => setPhase("out"), HOLD_UNTIL),
      window.setTimeout(() => setPhase("bar"), DONE_AT),
    ];
  }, []);

  useEffect(() => {
    if (autoPlay) {
      const id = requestAnimationFrame(play);
      return () => cancelAnimationFrame(id);
    }
  }, [autoPlay, play]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      timers.current.forEach(clearTimeout);
    },
    []
  );

  const count = easeOutCubic(clamp01((elapsed - COUNT_START) / COUNT_MS));
  const morph = easeInOutCubic(clamp01((elapsed - COUNT_START) / (COUNT_MS * 0.85)));
  const shape = toPath(from.map(([x, y], i) => [x + (to[i][0] - x) * morph, y + (to[i][1] - y) * morph] as Pt));
  const finalShape = toPath(to);

  const hero = capturedKm2 > 0 ? { label: "Territory captured", value: (capturedKm2 * count).toFixed(2), unit: "km²" } : { label: "Distance", value: (distanceKm * count).toFixed(2), unit: "km" };
  const collapsed = phase === "out" || phase === "bar";
  const summary = `${title}: ${distanceKm.toFixed(2)} km at ${pace} per km${capturedKm2 > 0 ? `, ${capturedKm2.toFixed(2)} km² captured` : ""}`;

  return (
    <div
      className={cn("relative overflow-hidden rounded-3xl bg-[#1c1c1e] text-white shadow-lg", className)}
      style={{
        height: collapsed ? BAR_H : EXPANDED_H,
        transition: "height 620ms cubic-bezier(0.34, 1.45, 0.64, 1)",
      }}
    >
      {phase === "in" && <PixelWipe direction="rtl" runKey={runKey} />}
      {phase === "out" && <PixelWipe direction="ltr" runKey={runKey} />}

      {/* Expanded: the recap itself */}
      <div
        className={cn("absolute inset-x-0 top-0 p-5 transition-opacity duration-200", collapsed ? "opacity-0" : "opacity-100")}
        style={{ height: EXPANDED_H }}
        aria-hidden={collapsed}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-footnote text-white/60">{hero.label}</div>
            <div className="mt-1 flex items-baseline gap-1.5 text-large font-bold">
              <Roller text={hero.value} />
              <span className="text-callout font-medium text-white/60">{hero.unit}</span>
            </div>
          </div>
          <svg viewBox="0 0 24 24" className="size-14 shrink-0" aria-hidden>
            <path d={shape} fill={YELLOW} />
          </svg>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div>
            <div className="text-caption text-white/60">Distance</div>
            <div className="flex items-baseline gap-1 text-title3 font-semibold">
              <Roller text={(distanceKm * count).toFixed(2)} />
              <span className="text-footnote text-white/60">km</span>
            </div>
          </div>
          <div>
            <div className="text-caption text-white/60">Pace</div>
            <div className="flex items-baseline gap-1 text-title3 font-semibold">
              <Roller text={formatSecPerKm(Math.max(1, paceSec * count))} />
              <span className="text-footnote text-white/60">/km</span>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsed: the compact bar, which replays on tap */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 flex items-center gap-3 px-4 transition-opacity duration-300",
          collapsed ? "opacity-100 delay-200" : "pointer-events-none opacity-0"
        )}
        style={{ height: BAR_H }}
      >
        <button
          type="button"
          onClick={onOpen ?? play}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
          aria-label={onOpen ? `Open ${summary}` : `Replay recap. ${summary}`}
        >
          <svg viewBox="0 0 24 24" className="size-8 shrink-0" aria-hidden>
            <path d={finalShape} fill={YELLOW} />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-callout font-semibold">{title}</span>
            <span className="block text-footnote tabular-nums text-white/60">
              {distanceKm.toFixed(2)} km · {pace} /km
            </span>
          </span>
          {capturedKm2 > 0 && (
            <span className="shrink-0 text-callout font-semibold tabular-nums" style={{ color: YELLOW }}>
              +{capturedKm2.toFixed(2)} km²
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={play}
          aria-label="Replay recap"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="size-4.5" />
        </button>
      </div>
      <span className="sr-only" role="status">
        {phase === "bar" ? summary : ""}
      </span>
    </div>
  );
}
