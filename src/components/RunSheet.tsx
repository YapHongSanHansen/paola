"use client";

import React from "react";
import { Flag, Pause, Play, Radio } from "lucide-react";

interface RunSheetProps {
  source: "gps" | "demo";
  isPaused: boolean;
  seconds: number;
  distanceKm: number;
  paceStr: string;
  capturedKm2: number;
  capturedNames: string[];
  onPauseResume: () => void;
  onFinish: () => void;
}

function formatTime(sec: number): string {
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

export default function RunSheet({
  source,
  isPaused,
  seconds,
  distanceKm,
  paceStr,
  capturedKm2,
  capturedNames,
  onPauseResume,
  onFinish,
}: RunSheetProps) {
  return (
    <div className="px-4 pt-1 pb-3 space-y-3">
      <div className="flex items-center justify-between">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
            isPaused
              ? "bg-slate-100 text-slate-500"
              : "bg-[#FC4C02]/10 text-[#FC4C02]"
          }`}
        >
          <Radio className={`w-3 h-3 ${isPaused ? "" : "animate-pulse"}`} />
          {isPaused ? "Paused" : source === "gps" ? "Live · GPS" : "Demo run"}
        </span>
        <span className="text-[11px] text-slate-500">
          {source === "gps"
            ? "Close a loop to capture the area inside"
            : "Simulated lap around APU"}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: "Time", value: formatTime(seconds) },
          { label: "Distance", value: `${distanceKm.toFixed(2)}`, unit: "km" },
          { label: "Pace", value: paceStr, unit: "/km" },
          { label: "Captured", value: capturedKm2.toFixed(2), unit: "km²" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl bg-slate-50 border border-slate-100 py-2">
            <div className="text-[10px] text-slate-500">{stat.label}</div>
            <div className="font-mono text-base font-extrabold text-slate-900 leading-tight">
              {stat.value}
            </div>
            {stat.unit && <div className="text-[10px] text-slate-400">{stat.unit}</div>}
          </div>
        ))}
      </div>

      {capturedNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {capturedNames.map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="inline-flex items-center gap-1 rounded-full bg-[#FC4C02]/10 border border-[#FC4C02]/30 px-2 py-0.5 text-[10px] font-bold text-[#C23A00]"
            >
              <Flag className="w-3 h-3" /> {name}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onPauseResume}
          className="py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {isPaused ? (
            <>
              <Play className="w-4 h-4 fill-slate-900" /> Resume
            </>
          ) : (
            <>
              <Pause className="w-4 h-4" /> Pause
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onFinish}
          className="py-3 rounded-2xl bg-[#FC4C02] hover:bg-[#ff5b17] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Flag className="w-4 h-4" /> Finish
        </button>
      </div>
    </div>
  );
}
