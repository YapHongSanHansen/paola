"use client";

import React from "react";
import {
  Activity,
  ChevronRight,
  Flame,
  Heart,
  HeartPulse,
  MapPin,
  ShieldCheck,
  Sparkles,
  Swords,
  ThumbsUp,
  Timer,
} from "lucide-react";
import {
  MerchantPromo,
  OwnerId,
  RunActivity,
  RunnerFriend,
  TerritoryZone,
} from "@/types/paola";

interface FeedTabProps {
  activities: RunActivity[];
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  zones: TerritoryZone[];
  featuredMerchant: MerchantPromo;
  onToggleKudos: (activityId: string) => void;
  onOpenRun: () => void;
  onOpenMap: () => void;
  onOpenMerchants: () => void;
  onOpenWellbeing: () => void;
}

export default function FeedTab({
  activities,
  runners,
  zones,
  featuredMerchant,
  onToggleKudos,
  onOpenRun,
  onOpenMap,
  onOpenMerchants,
  onOpenWellbeing,
}: FeedTabProps) {
  const you = runners.you;
  const yourZonesCount = zones.filter((z) => z.ownerId === "you").length;
  const contestedCount = zones.filter(
    (z) => z.ownerId === "you" && z.contested
  ).length;

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 space-y-4">
      {/* Strava-Inspired Weekly Telemetry Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#192338] via-[#121928] to-[#0E1420] border border-white/10 p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#FC4C02]">
              <Flame className="w-3.5 h-3.5" /> This Week · Turf Season 4
            </span>
            <h2 className="text-lg font-extrabold text-white mt-0.5">
              {yourZonesCount} of {zones.length} Zones Held
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenRun}
            className="px-3.5 py-2 rounded-2xl bg-[#FC4C02] hover:bg-[#ff5b17] text-white text-xs font-bold shadow-[0_4px_16px_rgba(252,76,2,0.45)] transition cursor-pointer"
          >
            Start Run
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-3.5">
          <div className="rounded-2xl bg-black/25 border border-white/5 px-3 py-2">
            <div className="text-[10px] text-slate-400">Weekly Dist</div>
            <div className="text-base font-mono font-bold text-white">
              {you.weeklyKm.toFixed(1)}{" "}
              <span className="text-[10px] font-sans text-slate-400">km</span>
            </div>
          </div>
          <div className="rounded-2xl bg-black/25 border border-white/5 px-3 py-2">
            <div className="text-[10px] text-slate-400">Avg Pace</div>
            <div className="text-base font-mono font-bold text-[#00C2A8]">
              {you.avgPace}
              <span className="text-[10px] font-sans text-slate-400">/km</span>
            </div>
          </div>
          <div className="rounded-2xl bg-black/25 border border-white/5 px-3 py-2">
            <div className="text-[10px] text-slate-400">Streak</div>
            <div className="text-base font-mono font-bold text-amber-400">
              {you.streakDays}d
            </div>
          </div>
        </div>

        {contestedCount > 0 && (
          <button
            type="button"
            onClick={onOpenMap}
            className="mt-3 w-full flex items-center justify-between rounded-2xl bg-red-500/10 border border-red-500/25 px-3 py-2 text-left cursor-pointer hover:bg-red-500/15 transition"
          >
            <div className="flex items-center gap-2 text-xs text-red-200">
              <Swords className="w-4 h-4 text-red-400 shrink-0" />
              <span>
                <strong className="text-white">Turf Alert:</strong>{" "}
                {contestedCount} of your zones under attack by friends
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-red-300 shrink-0" />
          </button>
        )}
      </section>

      {/* Community Health & Wellbeing Navigation Banner */}
      <button
        type="button"
        onClick={onOpenWellbeing}
        className="w-full text-left rounded-3xl bg-gradient-to-r from-emerald-950/80 to-teal-950/60 border border-emerald-500/25 p-3.5 flex items-center justify-between gap-3 hover:border-emerald-400/45 transition cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Wellbeing & Care Hub
              </span>
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
            </div>
            <div className="text-xs font-semibold text-white truncate">
              Pace Clubs · Hydration Stops · Non-Diagnostic Support
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-emerald-300 shrink-0" />
      </button>

      {/* Sponsored Merchant Spotlight Strip */}
      <button
        type="button"
        onClick={onOpenMerchants}
        className="w-full text-left rounded-3xl bg-[#131B2C] border border-amber-500/25 p-3.5 flex items-center justify-between gap-3 hover:border-amber-400/50 transition cursor-pointer"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
            <Sparkles className="w-3 h-3" /> Local Merchant Drop ·{" "}
            {featuredMerchant.discountBadge}
          </div>
          <div className="text-sm font-bold text-white truncate mt-0.5">
            {featuredMerchant.shopName}
          </div>
          <div className="text-xs text-slate-300 truncate">
            {featuredMerchant.productTitle} ·{" "}
            <span className="text-amber-300 font-semibold">
              {featuredMerchant.promoPrice}
            </span>
          </div>
        </div>
        <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400/15 text-amber-300 text-[11px] font-bold">
          View Deal
        </span>
      </button>

      {/* Strava-Style Activity Feed */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Crew Activity & Turf Captures
          </h3>
          <span className="text-[11px] text-slate-500">Live Friends Feed</span>
        </div>

        {activities.map((act) => {
          const runner = runners[act.runnerId];
          return (
            <article
              key={act.id}
              className="rounded-3xl bg-[#111827] border border-white/10 p-4 space-y-3"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0 border border-white/20"
                    style={{ backgroundColor: runner.color }}
                  >
                    {runner.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">
                        {runner.name}
                      </span>
                      {runner.status === "running" && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {act.timeAgo} · {runner.paceClub}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-white/5 text-slate-300 shrink-0">
                  {act.wellbeingTag.split("·")[0]}
                </span>
              </div>

              {/* Title & Turf Badge */}
              <div>
                <h4 className="text-[15px] font-bold text-white leading-snug">
                  {act.title}
                </h4>
                {act.zonesCaptured.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {act.zonesCaptured.map((zoneName) => (
                      <span
                        key={zoneName}
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border"
                        style={{
                          backgroundColor: `${runner.color}1F`,
                          borderColor: `${runner.color}55`,
                          color: "#F8FAFC",
                        }}
                      >
                        <MapPin
                          className="w-2.5 h-2.5"
                          style={{ color: runner.color }}
                        />
                        {act.stolenFromName
                          ? `Stole ${zoneName} (${act.stolenFromName})`
                          : `Captured ${zoneName}`}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Strava-style Telemetry + Mini Route Box */}
              <div className="grid grid-cols-12 gap-2 items-center rounded-2xl bg-[#0A0F1A] border border-white/5 p-3">
                <div className="col-span-8 grid grid-cols-3 gap-2">
                  <div>
                    <div className="text-[10px] text-slate-400">Distance</div>
                    <div className="text-sm font-mono font-bold text-white">
                      {act.distanceKm.toFixed(2)}
                      <span className="text-[10px] font-sans text-slate-400 ml-0.5">
                        km
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Pace</div>
                    <div className="text-sm font-mono font-bold text-[#FC4C02]">
                      {act.paceStr}
                      <span className="text-[10px] font-sans text-slate-400">
                        /km
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-0.5">
                      <Timer className="w-2.5 h-2.5" /> Time
                    </div>
                    <div className="text-sm font-mono font-bold text-slate-200">
                      {Math.round(act.durationMin)}m
                    </div>
                  </div>

                  {/* Mini split pace bars */}
                  <div className="col-span-3 pt-1">
                    <div className="flex items-end gap-1 h-5">
                      {act.splits.map((val, idx) => (
                        <div
                          key={idx}
                          className="flex-1 rounded-sm"
                          style={{
                            height: `${Math.max(28, val)}%`,
                            backgroundColor: runner.color,
                            opacity: 0.45 + idx * 0.08,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Mini GPS Route Thumbnail */}
                <div className="col-span-4 h-16 rounded-xl bg-[#111A2B] border border-white/5 flex items-center justify-center p-1">
                  <svg viewBox="0 0 105 72" className="w-full h-full">
                    <path
                      d={act.routePath}
                      fill="none"
                      stroke={runner.color}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-0.5 text-xs text-slate-400">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleKudos(act.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full transition cursor-pointer ${
                      act.likedByMe
                        ? "bg-[#FC4C02]/20 text-[#FC4C02] font-semibold"
                        : "bg-white/5 hover:bg-white/10 text-slate-300"
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{act.kudos} Kudos</span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Heart className="w-3 h-3 text-rose-400" /> {act.avgHr} bpm
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Activity className="w-3 h-3 text-[#00C2A8]" /> +{act.elevationM}m
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
