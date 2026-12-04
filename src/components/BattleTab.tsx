"use client";

import React, { useState } from "react";
import {
  Crown,
  Flame,
  ShieldAlert,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import {
  OwnerId,
  RunnerFriend,
  TerritoryZone,
  TurfEvent,
} from "@/types/paola";

interface BattleTabProps {
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  zones: TerritoryZone[];
  events: TurfEvent[];
  onChallengeFriend: (friend: RunnerFriend, targetZone?: TerritoryZone) => void;
}

export default function BattleTab({
  runners,
  zones,
  events,
  onChallengeFriend,
}: BattleTabProps) {
  const [challengedIds, setChallengedIds] = useState<string[]>([]);

  const ranked = Object.values(runners)
    .map((r) => {
      const owned = zones.filter((z) => z.ownerId === r.id);
      const pts = owned.reduce((acc, z) => acc + z.pointsValue, 0);
      return {
        ...r,
        liveZones: owned.length,
        turfPoints: pts,
        sharePct: Math.round((owned.length / zones.length) * 100),
      };
    })
    .sort((a, b) => b.liveZones - a.liveZones || b.turfPoints - a.turfPoints);

  const marcusZones = zones.filter((z) => z.ownerId === "marcus");
  const yourZones = zones.filter((z) => z.ownerId === "you");
  const primaryRival = runners.marcus;
  const contestedZone =
    zones.find((z) => z.ownerId === "marcus" && z.contested) ?? marcusZones[0];

  function handleSendChallenge(
    friend: RunnerFriend,
    targetZone?: TerritoryZone
  ) {
    if (!challengedIds.includes(friend.id)) {
      setChallengedIds((prev) => [...prev, friend.id]);
    }
    onChallengeFriend(friend, targetZone);
  }

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 space-y-4">
      {/* Head-to-Head Rival Turf War Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1C1629] via-[#131829] to-[#0D1320] border border-[#FC4C02]/30 p-4 space-y-3 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FC4C02]">
            <Swords className="w-3.5 h-3.5" /> Live Turf Rivalry
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">
            Ends Sun 11:59 PM
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-[#FC4C02] flex items-center justify-center text-xs font-extrabold text-white border-2 border-white/25">
              KR
            </div>
            <div>
              <div className="text-xs font-bold text-white">You</div>
              <div className="text-[11px] font-mono text-[#FC4C02] font-bold">
                {yourZones.length} zones
              </div>
            </div>
          </div>

          <div className="text-xs font-extrabold text-slate-500 px-2">VS</div>

          <div className="flex items-center gap-2 text-right">
            <div>
              <div className="text-xs font-bold text-white">
                {primaryRival.name}
              </div>
              <div className="text-[11px] font-mono text-[#00C2A8] font-bold">
                {marcusZones.length} zones
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#00C2A8] flex items-center justify-center text-xs font-extrabold text-slate-950 border-2 border-white/25">
              {primaryRival.initials}
            </div>
          </div>
        </div>

        {/* Tug-of-war bar */}
        <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
          <div
            className="h-full bg-[#FC4C02] transition-all duration-500"
            style={{
              width: `${Math.max(
                15,
                (yourZones.length /
                  Math.max(1, yourZones.length + marcusZones.length)) *
                  100
              )}%`,
            }}
          />
          <div className="h-full flex-1 bg-[#00C2A8]" />
        </div>

        {contestedZone && (
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-black/30 border border-white/5 px-3 py-2">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">
                Hot Contested Sector
              </div>
              <div className="text-xs font-bold text-white truncate">
                {contestedZone.name} · Target {contestedZone.requiredPace}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSendChallenge(primaryRival, contestedZone)}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-[#FC4C02] hover:bg-[#ff5b17] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
            >
              <Zap className="w-3 h-3" /> Steal Now
            </button>
          </div>
        )}
      </section>

      {/* Crew Turf Leaderboard */}
      <section className="rounded-3xl bg-[#111827] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" /> City Turf Standings
          </h3>
          <span className="text-[11px] text-slate-400">
            {zones.length} Total Sectors
          </span>
        </div>

        <div className="space-y-2">
          {ranked.map((runner, index) => {
            const isYou = runner.id === "you";
            const alreadyChallenged = challengedIds.includes(runner.id);
            return (
              <div
                key={runner.id}
                className={`rounded-2xl p-3 border flex items-center justify-between gap-2 ${
                  isYou
                    ? "bg-[#FC4C02]/10 border-[#FC4C02]/40"
                    : "bg-[#0B101C] border-white/5"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-5 text-center font-mono text-xs font-extrabold text-slate-400">
                    {index === 0 ? (
                      <Crown className="w-4 h-4 text-amber-400 mx-auto" />
                    ) : (
                      `#${index + 1}`
                    )}
                  </div>
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0"
                    style={{ backgroundColor: runner.color }}
                  >
                    {runner.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white truncate">
                        {runner.name}
                      </span>
                      {runner.status === "running" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {runner.weeklyKm.toFixed(1)} km · {runner.avgPace}/km
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-mono font-extrabold text-white">
                      {runner.liveZones} zones
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {runner.turfPoints} pts
                    </div>
                  </div>
                  {!isYou && (
                    <button
                      type="button"
                      onClick={() => handleSendChallenge(runner)}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                        alreadyChallenged
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-white/10 hover:bg-white/15 text-white"
                      }`}
                    >
                      {alreadyChallenged ? "Challenged" : "Battle"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Turf War Battle Log */}
      <section className="rounded-3xl bg-[#111827] border border-white/10 p-4 space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-rose-400" /> Recent Turf Skirmishes
        </h3>
        <div className="space-y-2">
          {events.map((ev) => {
            const actor = runners[ev.actorId];
            const target = ev.targetId ? runners[ev.targetId] : null;
            return (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 text-xs rounded-2xl bg-[#0B101C] border border-white/5 px-3 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Flame
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: actor.color }}
                  />
                  <p className="text-slate-200 truncate">
                    <strong className="text-white">{actor.name}</strong>{" "}
                    {ev.action === "stole" && target
                      ? `stole ${ev.zoneName} from ${target.name.split(" ")[0]}`
                      : ev.action === "defended"
                      ? `defended ${ev.zoneName}`
                      : ev.action === "captured"
                      ? `captured ${ev.zoneName}`
                      : `challenged ${ev.zoneName}`}
                  </p>
                </div>
                <span className="text-[10px] text-slate-500 shrink-0">
                  {ev.timeAgo}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
