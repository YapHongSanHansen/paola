"use client";

import React, { useState } from "react";
import {
  Battery,
  Maximize2,
  Minimize2,
  Signal,
  Smartphone,
  Wifi,
} from "lucide-react";

interface IPhone16ProMaxShellProps {
  children: React.ReactNode;
  isRunning: boolean;
  livePace: string;
  liveSeconds: number;
  zonesCapturedThisRun: number;
  onTapDynamicIsland?: () => void;
}

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function IPhone16ProMaxShell({
  children,
  isRunning,
  livePace,
  liveSeconds,
  zonesCapturedThisRun,
  onTapDynamicIsland,
}: IPhone16ProMaxShellProps) {
  const [desktopFramed, setDesktopFramed] = useState(true);

  const screen = (
    <div className="phone-screen">
      {/* iPhone 16 Pro Max Top Status Bar + Dynamic Island */}
      <div className="absolute inset-x-0 top-0 z-40 px-6 pt-3 pb-3 bg-gradient-to-b from-white/90 via-white/60 to-white/0 flex items-center justify-between select-none pointer-events-none">
        <span className="text-[13px] font-semibold tracking-tight text-slate-900">
          9:41
        </span>

        {/* Dynamic Island — transforms into Live Activity pill when running! */}
        <button
          type="button"
          onClick={onTapDynamicIsland}
          className={`pointer-events-auto transition-all duration-300 rounded-full bg-black border border-slate-200 flex items-center justify-center cursor-pointer ${
            isRunning
              ? "px-3 h-[30px] gap-2.5 shadow-[0_0_18px_rgba(252,76,2,0.35)] border-[#FC4C02]/50"
              : "w-[122px] h-[30px]"
          }`}
          title={isRunning ? "Return to Live Run" : "Dynamic Island"}
        >
          {isRunning ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#FC4C02] animate-pulse" />
              <span className="font-mono text-caption font-bold text-white">
                {livePace}
              </span>
              <span className="text-caption text-slate-400">|</span>
              <span className="font-mono text-caption text-[#00C2A8] font-semibold">
                {formatTimer(liveSeconds)}
              </span>
              {zonesCapturedThisRun > 0 && (
                <span className="text-caption font-bold px-1.5 py-0.5 rounded-full bg-[#FC4C02]/20 text-[#FC4C02]">
                  +{zonesCapturedThisRun}
                </span>
              )}
            </>
          ) : (
            <div className="flex items-center justify-end w-full px-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1C2230] ring-1 ring-white/10" />
            </div>
          )}
        </button>

        <div className="flex items-center gap-1.5 text-slate-900">
          <Signal className="w-3.5 h-3.5" />
          <Wifi className="w-3.5 h-3.5" />
          <Battery className="w-4 h-4 fill-slate-900" />
        </div>
      </div>

      {/* Main App Content */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        {children}
      </div>

      {/* Bottom Home Indicator Safe Area */}
      <div className="absolute inset-x-0 bottom-0 z-40 h-5 flex items-center justify-center pointer-events-none">
        <div className="w-32 h-1 rounded-full bg-slate-900/20" />
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full bg-[radial-gradient(circle_at_top,#FFFFFF_0%,#E6EBF1_62%)] flex flex-col items-center justify-center sm:py-4 sm:px-4">
      {/* Desktop Preview Bar (hidden on actual mobile screens) */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-[460px] mb-3 px-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-slate-700 font-medium">
            <Smartphone className="w-3.5 h-3.5 text-[#FC4C02]" />
            iPhone 16 Pro Max · 440 × 956
          </span>
          <span className="text-caption text-slate-400">Frontend Prototype</span>
        </div>
        <button
          type="button"
          onClick={() => setDesktopFramed((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-100 border border-slate-200 px-2.5 py-1 text-slate-600 transition cursor-pointer"
        >
          {desktopFramed ? (
            <>
              <Maximize2 className="w-3 h-3" />
              Expand
            </>
          ) : (
            <>
              <Minimize2 className="w-3 h-3" />
              Device Frame
            </>
          )}
        </button>
      </div>

      {desktopFramed ? (
        // Titanium frame at true 440 × 956, scaled to fit (see .phone-* in globals.css)
        <div className="phone-stage">
          <div className="phone-device">{screen}</div>
        </div>
      ) : (
        <div className="w-full h-dvh sm:max-w-[520px] sm:h-[calc(100dvh-56px)] sm:rounded-[28px] sm:border sm:border-slate-200 overflow-hidden">
          {screen}
        </div>
      )}
    </div>
  );
}
