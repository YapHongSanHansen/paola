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

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(circle_at_top,#182135_0%,#06080D_62%)] flex flex-col items-center justify-center sm:py-4 sm:px-4">
      {/* Desktop Preview Bar (hidden on actual mobile screens) */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-[460px] mb-3 px-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-slate-200 font-medium">
            <Smartphone className="w-3.5 h-3.5 text-[#FC4C02]" />
            iPhone 16 Pro Max · 440 × 956
          </span>
          <span className="text-[11px] text-slate-500">Frontend Prototype</span>
        </div>
        <button
          type="button"
          onClick={() => setDesktopFramed((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 text-slate-300 transition cursor-pointer"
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

      {/* Outer Titanium Frame on Desktop when framed; Fullscreen on actual phone */}
      <div
        className={
          desktopFramed
            ? "relative w-full h-[100dvh] sm:w-[440px] sm:h-[900px] sm:max-h-[calc(100vh-56px)] bg-[#0B0F17] sm:rounded-[54px] sm:border-[7px] sm:border-[#252A34] sm:shadow-[0_30px_90px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.08)] overflow-hidden flex flex-col"
            : "relative w-full h-[100dvh] sm:max-w-[520px] sm:h-[calc(100vh-56px)] bg-[#0B0F17] sm:rounded-[28px] sm:border sm:border-white/10 overflow-hidden flex flex-col"
        }
      >
        {/* iPhone 16 Pro Max Top Status Bar + Dynamic Island */}
        <div className="relative z-40 shrink-0 px-6 pt-3 pb-2 bg-[#0B0F17]/95 backdrop-blur-md flex items-center justify-between select-none">
          <span className="text-[13px] font-semibold tracking-tight text-white">
            9:41
          </span>

          {/* Dynamic Island — transforms into Live Activity pill when running! */}
          <button
            type="button"
            onClick={onTapDynamicIsland}
            className={`transition-all duration-300 rounded-full bg-black border border-white/10 flex items-center justify-center cursor-pointer ${
              isRunning
                ? "px-3 h-[30px] gap-2.5 shadow-[0_0_18px_rgba(252,76,2,0.35)] border-[#FC4C02]/50"
                : "w-[122px] h-[30px]"
            }`}
            title={isRunning ? "Return to Live Run" : "Dynamic Island"}
          >
            {isRunning ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#FC4C02] animate-pulse" />
                <span className="font-mono text-[11px] font-bold text-white">
                  {livePace}
                </span>
                <span className="text-[10px] text-slate-400">|</span>
                <span className="font-mono text-[11px] text-[#00C2A8] font-semibold">
                  {formatTimer(liveSeconds)}
                </span>
                {zonesCapturedThisRun > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#FC4C02]/20 text-[#FC4C02]">
                    +{zonesCapturedThisRun}
                  </span>
                )}
              </>
            ) : (
              <div className="flex items-center justify-end w-full px-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[#131824] ring-1 ring-white/10" />
              </div>
            )}
          </button>

          <div className="flex items-center gap-1.5 text-white">
            <Signal className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            <Battery className="w-4 h-4 fill-white" />
          </div>
        </div>

        {/* Main App Content */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          {children}
        </div>

        {/* Bottom Home Indicator Safe Area */}
        <div className="shrink-0 h-5 bg-[#0B0F17] flex items-center justify-center pointer-events-none">
          <div className="w-32 h-1 rounded-full bg-white/30" />
        </div>
      </div>
    </div>
  );
}
