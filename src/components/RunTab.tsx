"use client";

import React from "react";
import {
  Flame,
  Gauge,
  Heart,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Square,
  Zap,
} from "lucide-react";
import TerritoryMap from "@/components/TerritoryMap";
import {
  MapLayer,
  MerchantPromo,
  OwnerId,
  RunnerFriend,
  TerritoryZone,
} from "@/types/paola";

interface RunTabProps {
  zones: TerritoryZone[];
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  merchants: MerchantPromo[];
  isRunning: boolean;
  isPaused: boolean;
  liveSeconds: number;
  liveDistanceKm: number;
  livePace: string;
  liveHr: number;
  simSpeed: 1 | 3;
  onToggleSimSpeed: () => void;
  runnerPosition: [number, number];
  trailPoints: [number, number][];
  activeCaptureZoneId: string | null;
  activeCaptureProgress: number;
  capturedZonesThisRun: string[];
  liveBanner: string | null;
  targetZoneName?: string | null;
  onStartRun: () => void;
  onPauseResume: () => void;
  onFinishRun: () => void;
  onSelectZone: (zoneId: string) => void;
}

function formatRunTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function RunTab({
  zones,
  runners,
  merchants,
  isRunning,
  isPaused,
  liveSeconds,
  liveDistanceKm,
  livePace,
  liveHr,
  simSpeed,
  onToggleSimSpeed,
  runnerPosition,
  trailPoints,
  activeCaptureZoneId,
  activeCaptureProgress,
  capturedZonesThisRun,
  liveBanner,
  targetZoneName,
  onStartRun,
  onPauseResume,
  onFinishRun,
  onSelectZone,
}: RunTabProps) {
  const activeZone = zones.find((z) => z.id === activeCaptureZoneId);

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 space-y-3.5">
      {/* Live Capture Toast */}
      {liveBanner && (
        <div className="rounded-2xl bg-gradient-to-r from-[#FC4C02] to-amber-500 px-3.5 py-2.5 text-white text-xs font-extrabold flex items-center justify-between shadow-lg">
          <span className="flex items-center gap-2">
            <Flame className="w-4 h-4 shrink-0" />
            {liveBanner}
          </span>
          <span className="text-[10px] bg-black/25 px-2 py-0.5 rounded-full">
            LIVE
          </span>
        </div>
      )}

      {/* Compact Interactive Territory Map */}
      <TerritoryMap
        zones={zones}
        runners={runners}
        merchants={merchants}
        selectedZoneId={activeCaptureZoneId}
        onSelectZone={onSelectZone}
        layer={"turf" as MapLayer}
        showLayerChips={false}
        isRunning={isRunning && !isPaused}
        runnerPosition={runnerPosition}
        trailPoints={trailPoints}
        activeCaptureZoneId={isRunning ? activeCaptureZoneId : null}
        activeCaptureProgress={activeCaptureProgress}
        compact
      />

      {/* Current Zone Capture Status Pill */}
      <div className="rounded-2xl bg-[#111827] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FC4C02]/15 border border-[#FC4C02]/40 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-[#FC4C02]" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              {isRunning
                ? "Active Territory Sector"
                : targetZoneName
                ? `Target Zone: ${targetZoneName}`
                : "GPS Ready · Perdana Botanical"}
            </div>
            <div className="text-xs font-bold text-white truncate">
              {activeZone
                ? activeZone.ownerId === "you"
                  ? `${activeZone.name} (Yours · Defending)`
                  : `Capturing ${activeZone.name} (${Math.round(
                      activeCaptureProgress
                    )}%)`
                : "Press Start Run to capture turf along your route"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSimSpeed}
          className="shrink-0 px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1 cursor-pointer"
          title="Demo simulation speed"
        >
          <Zap className="w-3 h-3" /> {simSpeed}x Demo
        </button>
      </div>

      {/* Strava-Style Big Athletic Telemetry HUD */}
      <section className="rounded-3xl bg-[#101725] border border-white/10 p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-black/30 border border-white/5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-[#FC4C02]" /> Current Pace
            </div>
            <div className="text-3xl font-mono font-extrabold text-white mt-1 tracking-tight">
              {livePace}
              <span className="text-xs font-sans font-medium text-slate-400 ml-1">
                /km
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-black/30 border border-white/5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Distance
            </div>
            <div className="text-3xl font-mono font-extrabold text-[#00C2A8] mt-1 tracking-tight">
              {liveDistanceKm.toFixed(2)}
              <span className="text-xs font-sans font-medium text-slate-400 ml-1">
                km
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/5 px-3 py-2">
            <div className="text-[10px] text-slate-400">Duration</div>
            <div className="text-base font-mono font-bold text-white">
              {formatRunTime(liveSeconds)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 px-3 py-2">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Heart className="w-3 h-3 text-rose-400" /> Heart Rate
            </div>
            <div className="text-base font-mono font-bold text-rose-300">
              {liveHr} <span className="text-[10px] font-sans">bpm</span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 px-3 py-2">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[#FC4C02]" /> Captured
            </div>
            <div className="text-base font-mono font-bold text-amber-300">
              +{capturedZonesThisRun.length}{" "}
              <span className="text-[10px] font-sans">zones</span>
            </div>
          </div>
        </div>

        {/* Captured Zones Pills */}
        {capturedZonesThisRun.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {capturedZonesThisRun.map((zName) => (
              <span
                key={zName}
                className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FC4C02]/20 border border-[#FC4C02]/40 text-[#FC4C02]"
              >
                ✓ {zName}
              </span>
            ))}
          </div>
        )}

        {/* Primary Run Controls */}
        {!isRunning ? (
          <button
            type="button"
            onClick={onStartRun}
            className="w-full py-4 rounded-2xl bg-[#FC4C02] hover:bg-[#ff5b17] text-white font-extrabold text-sm tracking-wide flex items-center justify-center gap-2.5 shadow-[0_10px_28px_rgba(252,76,2,0.45)] transition cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            START TERRITORY RUN
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onPauseResume}
              className="py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-white" /> Resume
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4" /> Pause
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onFinishRun}
              className="py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Square className="w-4 h-4 fill-slate-950" /> Finish & Claim
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
