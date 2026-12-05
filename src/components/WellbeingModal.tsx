"use client";

import React, { useState } from "react";
import {
  Check,
  Compass,
  HeartPulse,
  ShieldCheck,
  Smile,
  Sparkles,
  X,
} from "lucide-react";
import { WellbeingService } from "@/types/paola";

interface WellbeingModalProps {
  services: WellbeingService[];
  onClose: () => void;
  onJumpToWellbeingMap: () => void;
}

const MOODS = [
  { id: "energized", label: "Energized", tip: "Great day for a tempo turf capture!" },
  { id: "steady", label: "Steady", tip: "Try an easy conversational 5:30/km loop." },
  { id: "sore", label: "Legs Sore", tip: "Swap battle pace for a walk-jog & StrideLab recovery." },
  { id: "stressed", label: "Need De-Stress", tip: "Join tonight's Mindful 5K crew or green park loop." },
];

export default function WellbeingModal({
  services,
  onClose,
  onJumpToWellbeingMap,
}: WellbeingModalProps) {
  const [selectedMood, setSelectedMood] = useState<string>("steady");
  const [rsvped, setRsvped] = useState<string[]>([]);

  const moodObj = MOODS.find((m) => m.id === selectedMood) ?? MOODS[1];

  function handleAction(service: WellbeingService) {
    if (service.id === "wb3") {
      onJumpToWellbeingMap();
      onClose();
      return;
    }
    if (!rsvped.includes(service.id)) {
      setRsvped((prev) => [...prev, service.id]);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-[408px] max-h-[84%] overflow-y-auto no-scrollbar rounded-3xl bg-white border border-emerald-500/30 p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              <ShieldCheck className="w-3.5 h-3.5" /> Community Health & Wellbeing
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Care Navigation & Support
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Non-diagnostic Check-in */}
        <div className="rounded-2xl bg-emerald-50 border border-emerald-500/25 p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
            <Smile className="w-4 h-4 text-emerald-600" /> Today&apos;s Wellbeing Check-In
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MOODS.map((m) => {
              const active = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMood(m.id)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold border text-left transition cursor-pointer ${
                    active
                      ? "bg-emerald-400 text-slate-950 border-emerald-300 font-bold"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-emerald-800 flex items-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>{moodObj.tip}</span>
          </p>
        </div>

        {/* Service Navigation Cards */}
        <div className="space-y-2.5">
          {services.map((svc) => {
            const done = rsvped.includes(svc.id);
            return (
              <div
                key={svc.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700">
                    {svc.category}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {svc.availability}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{svc.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {svc.description}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-slate-500 inline-flex items-center gap-1">
                    <HeartPulse className="w-3 h-3 text-emerald-600" />
                    {svc.nonDiagnosticNote}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAction(svc)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                      done
                        ? "bg-emerald-500/20 text-emerald-700 border border-emerald-500/30"
                        : "bg-emerald-400 hover:bg-emerald-300 text-slate-950"
                    }`}
                  >
                    {done ? (
                      <>
                        <Check className="w-3 h-3" /> Connected
                      </>
                    ) : (
                      <>
                        <Compass className="w-3 h-3" /> {svc.actionLabel}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
