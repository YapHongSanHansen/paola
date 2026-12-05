"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { RotateCcw } from "lucide-react";
import type { LatLng } from "@/data/apuPlayArea";
import { cn } from "@/lib/utils";

/*
 * Run Recap: a short motion sequence that replays a run's numbers.
 * Timings follow the designer-skills motion system (animation-principles,
 * motion-system): stagger 14ms a column, every sequence under 700ms, ease-out
 * on entry, ease-in on exit, spring only for the tactile collapse.
 *
 *   0ms      idle: the card is solid charcoal, nothing shown yet
 *   0–330    a band of tiles sweeps right → left; the content is revealed
 *            right behind it by a clip-path moving the same way
 *   250–1150 the numbers roll like an odometer (ease-out); the pin morphs
 *            into the run's territory (ease-in-out, 700ms); pace slides in
 *   2300     a band sweeps left → right, the content fades out (ease-in) and
 *            the card springs down into a bar
 *
 * Tiles, digits and the reveal animate only transform, opacity and clip-path.
 */

const COLS = 18;
const ROWS = 9;
const EXPANDED_H = 196;
const BAR_H = 64;
const COL_STAGGER = 14;
const COUNT_START = 250;
const COUNT_MS = 900;
const MORPH_MS = 700;
const HOLD_UNTIL = 2300;
const DONE_AT = 2950;
const MORPH_POINTS = 64;
const YELLOW = "#FFD60A";

type Phase = "idle" | "in" | "out" | "bar";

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

// ---- odometer -----------------------------------------------------------

/**
 * A true odometer. Each column sits at a fractional position driven by the
 * value itself (no CSS transitions), and a column only rolls forward while
 * the column to its right passes 9 → 0. The width is fixed from the final
 * value, so nothing shifts as the number grows.
 */
function Odometer({ value, final, decimals, className }: { value: number; final: number; decimals: number; className?: string }) {
  const finalText = final.toFixed(decimals);
  const digitCount = finalText.replace(".", "").length;
  const intDigits = finalText.split(".")[0].length;
  const units = Math.min(value, final) * 10 ** decimals;

  const columns = Array.from({ length: digitCount }, (_, k) => {
    const place = 10 ** (digitCount - 1 - k);
    let offset: number;
    if (place === 1) {
      offset = units % 10;
    } else {
      const lower = (units / (place / 10)) % 10;
      offset = (Math.floor(units / place) % 10) + Math.max(0, lower - 9);
    }
    // Hide leading zeros without changing the width.
    const visible = k >= intDigits - 1 || units >= place;
    return { k, offset, visible };
  });

  return (
    <span className={cn("inline-flex tabular-nums", className)} aria-hidden>
      {columns.map(({ k, offset, visible }) => (
        <span key={k} className="contents">
          {k === intDigits && <span className="leading-none">.</span>}
          <span
            className="relative inline-block h-[1em] w-[0.62em] overflow-hidden leading-none transition-opacity duration-150"
            style={{ opacity: visible ? 1 : 0 }}
          >
            <span
              className="absolute inset-x-0 top-0 flex flex-col will-change-transform"
              style={{ transform: `translateY(-${(offset * 100) / 11}%)` }}
            >
              {"01234567890".split("").map((d, i) => (
                <span key={i} className="h-[1em] text-center leading-none">
                  {d}
                </span>
              ))}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

// ---- pixel wipe ---------------------------------------------------------

/** Deterministic 0–1 noise so the mosaic looks random but never reshuffles between renders. */
const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A band of tiles that sweeps across once. Each tile flashes on and clears, so the band moves. */
function PixelWipe({ direction, runKey }: { direction: "rtl" | "ltr"; runKey: number }) {
  const tiles = useMemo(
    () =>
      Array.from({ length: COLS * ROWS }, (_, i) => {
        const col = i % COLS;
        const order = direction === "rtl" ? COLS - 1 - col : col;
        return {
          i,
          delay: order * COL_STAGGER + noise(i) * 40,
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
  const [phase, setPhase] = useState<Phase>(autoPlay ? "idle" : "bar");
  const [elapsed, setElapsed] = useState(autoPlay ? 0 : DONE_AT);
  const [runKey, setRunKey] = useState(0);
  const raf = useRef(0);
  const timers = useRef<number[]>([]);

  const from = useMemo(() => pinShape(), []);
  const to = useMemo(() => routeShape(route), [route]);

  const stop = () => {
    cancelAnimationFrame(raf.current);
    timers.current.forEach(clearTimeout);
  };

  const play = useCallback(() => {
    stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setElapsed(DONE_AT);
      setPhase("bar");
      return;
    }
    setRunKey((k) => k + 1);
    setElapsed(0);
    setPhase("in");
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

  // Start once, from the idle frame, so the first thing seen is the wipe itself.
  useEffect(() => {
    if (!autoPlay) return;
    const id = requestAnimationFrame(play);
    return () => {
      cancelAnimationFrame(id);
      stop();
    };
  }, [autoPlay, play]);

  const count = easeOutCubic(clamp01((elapsed - COUNT_START) / COUNT_MS));
  const morph = easeInOutCubic(clamp01((elapsed - COUNT_START) / MORPH_MS));
  const shape = toPath(from.map(([x, y], i) => [x + (to[i][0] - x) * morph, y + (to[i][1] - y) * morph] as Pt));
  const finalShape = toPath(to);

  const hero =
    capturedKm2 > 0
      ? { label: "Territory captured", final: capturedKm2, unit: "km²" }
      : { label: "Distance", final: distanceKm, unit: "km" };
  const collapsed = phase === "out" || phase === "bar";
  const summary = `${title}: ${distanceKm.toFixed(2)} km at ${pace} per km${capturedKm2 > 0 ? `, ${capturedKm2.toFixed(2)} km² captured` : ""}`;

  return (
    <div
      className={cn("relative overflow-hidden rounded-3xl bg-[#1c1c1e] text-white shadow-lg", className)}
      style={{
        height: collapsed ? BAR_H : EXPANDED_H,
        // Spring on the collapse only, a beat after the exit wipe starts.
        transition: "height 600ms cubic-bezier(0.34, 1.4, 0.64, 1) 120ms",
      }}
    >
      {phase === "in" && <PixelWipe direction="rtl" runKey={runKey} />}
      {phase === "out" && <PixelWipe direction="ltr" runKey={runKey} />}

      {/* Expanded: revealed right → left just behind the tile band */}
      <div
        key={runKey}
        className={cn(
          "absolute inset-x-0 top-0 p-5",
          phase === "in" && "recap-reveal",
          phase === "idle" && "[clip-path:inset(0_0_0_100%)]",
          collapsed && "opacity-0 transition-opacity duration-150 ease-in"
        )}
        style={{ height: EXPANDED_H }}
        aria-hidden={phase !== "in"}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-footnote text-white/60">{hero.label}</div>
            <div className="mt-1 flex items-baseline gap-1.5 text-large font-bold">
              <Odometer value={hero.final * count} final={hero.final} decimals={2} />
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
              <Odometer value={distanceKm * count} final={distanceKm} decimals={2} />
              <span className="text-footnote text-white/60">km</span>
            </div>
          </div>
          {/* Pace isn't a quantity that grows, so it slides in rather than counting up. */}
          <div className={cn(phase === "in" && "animate-rise")} style={{ animationDelay: `${COUNT_START + 200}ms` }}>
            <div className="text-caption text-white/60">Pace</div>
            <div className="flex items-baseline gap-1 text-title3 font-semibold tabular-nums">
              {pace}
              <span className="text-footnote text-white/60">/km</span>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsed: the compact bar, which replays on tap */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 flex items-center gap-3 px-4 transition-opacity duration-200 ease-out",
          collapsed ? "opacity-100 delay-300" : "pointer-events-none opacity-0"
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
