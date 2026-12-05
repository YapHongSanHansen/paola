"use client";

import React from "react";
import {
  Award,
  CheckCircle2,
  Flame,
  Gift,
  Share2,
  Sparkles,
  X,
} from "lucide-react";

interface PostRunSummaryModalProps {
  distanceKm: number;
  durationSec: number;
  paceStr: string;
  avgHr: number;
  capturedZones: string[];
  unlockedMerchantNames: string[];
  onClose: () => void;
  onViewMerchants: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

export default function PostRunSummaryModal({
  distanceKm,
  durationSec,
  paceStr,
  avgHr,
  capturedZones,
  unlockedMerchantNames,
  onClose,
  onViewMerchants,
}: PostRunSummaryModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-md flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-[395px] rounded-3xl bg-gradient-to-b from-white to-slate-50 border border-[#FC4C02]/40 p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-[#FC4C02]/20 border border-[#FC4C02]/40 flex items-center justify-center">
              <Award className="w-5 h-5 text-[#FC4C02]" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FC4C02]">
                Run Logged & Posted to Feed
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                Turf Conquest Complete!
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
            <div className="text-[10px] text-slate-500">Distance</div>
            <div className="text-base font-mono font-extrabold text-slate-900">
              {distanceKm.toFixed(2)} km
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
            <div className="text-[10px] text-slate-500">Avg Pace</div>
            <div className="text-base font-mono font-extrabold text-[#FC4C02]">
              {paceStr}/km
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
            <div className="text-[10px] text-slate-500">Duration</div>
            <div className="text-base font-mono font-extrabold text-[#00A38D]">
              {formatDuration(durationSec)}
            </div>
          </div>
        </div>

        {/* Captured Zones */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#FC4C02]" /> Territories Captured
            </span>
            <span className="font-mono text-amber-700 font-bold">
              +{capturedZones.length * 150} pts
            </span>
          </div>
          {capturedZones.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {capturedZones.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FC4C02]/20 text-slate-900 border border-[#FC4C02]/40"
                >
                  <CheckCircle2 className="w-3 h-3 text-[#FC4C02]" /> {name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              No new territory this time. Close a loop to capture one.
              {avgHr > 0 ? ` · Avg HR ${avgHr} bpm` : ""}
            </p>
          )}
        </div>

        {/* Unlocked Merchant Rewards */}
        {unlockedMerchantNames.length > 0 && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
              <Gift className="w-4 h-4" /> New Merchant Perks Unlocked!
            </div>
            <p className="text-xs text-slate-700">
              {unlockedMerchantNames.join(", ")} now ready to claim in Perks.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewMerchants();
            }}
            className="py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Sparkles className="w-4 h-4" /> Claim Perks
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Share2 className="w-4 h-4" /> View Feed
          </button>
        </div>
      </div>
    </div>
  );
}
