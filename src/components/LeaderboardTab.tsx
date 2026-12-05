"use client";

import React, { useState } from "react";
import { Crown, Flame, Medal, Trophy } from "lucide-react";
import { areaKm2 } from "@/data/apuPlayArea";
import { Territory } from "@/data/territories";
import { RunnerFriend, TurfEvent } from "@/types/paola";

type RankBy = "area" | "distance";

const countTerritories = (n: number) => `${n} ${n === 1 ? "territory" : "territories"}`;

interface LeaderboardTabProps {
  runners: Record<string, RunnerFriend>;
  territories: Territory[];
  events: TurfEvent[];
}

const MEDAL_COLORS = ["text-amber-500", "text-slate-400", "text-orange-700"];

export default function LeaderboardTab({
  runners,
  territories,
  events,
}: LeaderboardTabProps) {
  const [rankBy, setRankBy] = useState<RankBy>("area");

  const ranked = Object.values(runners)
    .map((r) => {
      const owned = territories.filter((t) => t.ownerId === r.id);
      return {
        ...r,
        territoryCount: owned.length,
        areaKm2: owned.reduce((acc, t) => acc + areaKm2(t.path), 0),
      };
    })
    .sort((a, b) =>
      rankBy === "area" ? b.areaKm2 - a.areaKm2 : b.weeklyKm - a.weeklyKm
    );

  const yourIndex = ranked.findIndex((r) => r.id === "you");
  const you = yourIndex >= 0 ? ranked[yourIndex] : null;

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24 space-y-4">
      {/* Your standing */}
      <section className="rounded-3xl bg-gradient-to-br from-orange-50 via-white to-slate-50 border border-[#FC4C02]/25 p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FC4C02]">
            <Trophy className="w-3.5 h-3.5" /> Leaderboard
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Live
          </span>
        </div>

        {you ? (
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[11px] text-slate-500">Your rank</div>
            <div className="text-3xl font-extrabold text-slate-900 leading-none mt-1">
              #{yourIndex + 1}
              <span className="text-sm font-semibold text-slate-400">
                {" "}
                of {ranked.length}
              </span>
            </div>
          </div>
          <div className="text-right text-xs text-slate-600 font-mono">
            <div>
              <span className="font-extrabold text-slate-900">
                {you.areaKm2.toFixed(2)}
              </span>{" "}
              km² · {countTerritories(you.territoryCount)}
            </div>
            <div>
              <span className="font-extrabold text-slate-900">
                {you.weeklyKm.toFixed(1)}
              </span>{" "}
              km this week
            </div>
          </div>
        </div>
        ) : (
          <p className="text-xs text-slate-600">
            Pick a runner name on the Home tab to join the ranking.
          </p>
        )}

        {/* Rank-by toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
          {(
            [
              { id: "area", label: "Territory" },
              { id: "distance", label: "Distance" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRankBy(opt.id)}
              className={`py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                rankBy === opt.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Rankings */}
      <section className="rounded-3xl bg-white border border-slate-200 p-4 space-y-2 shadow-sm">
        {ranked.length === 0 && (
          <p className="text-xs text-slate-500">No runners yet. Be the first!</p>
        )}
        {ranked.map((runner, index) => {
          const isYou = runner.id === "you";
          return (
            <div
              key={runner.id}
              className={`rounded-2xl p-3 border flex items-center justify-between gap-2 ${
                isYou
                  ? "bg-[#FC4C02]/10 border-[#FC4C02]/40"
                  : "bg-slate-50 border-slate-100"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-6 flex justify-center font-mono text-xs font-extrabold text-slate-500">
                  {index === 0 ? (
                    <Crown className="w-4 h-4 text-amber-500" />
                  ) : index < 3 ? (
                    <Medal className={`w-4 h-4 ${MEDAL_COLORS[index]}`} />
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
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {runner.name}
                    </span>
                    {runner.status === "running" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {runner.paceClub}
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm font-mono font-extrabold text-slate-900">
                  {rankBy === "area"
                    ? `${runner.areaKm2.toFixed(2)} km²`
                    : `${runner.weeklyKm.toFixed(1)} km`}
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {rankBy === "area"
                    ? countTerritories(runner.territoryCount)
                    : runner.avgPace === "--:--"
                    ? "No runs this week"
                    : `${runner.avgPace}/km avg`}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Recent captures */}
      <section className="rounded-3xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-[#FC4C02]" /> Recent Captures
        </h3>
        <div className="space-y-2">
          {events.length === 0 && (
            <p className="text-xs text-slate-500">
              No captures yet. Run a loop to claim the first territory.
            </p>
          )}
          {events.map((ev) => {
            const actor = runners[ev.actorId];
            const target = ev.targetId ? runners[ev.targetId] : null;
            return (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-2 text-xs rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: actor.color }}
                  />
                  <p className="text-slate-700 truncate">
                    <strong className="text-slate-900">{actor.name}</strong>{" "}
                    {ev.action === "stole" && target
                      ? `took ${ev.zoneName} from ${target.name.split(" ")[0]}`
                      : ev.action === "defended"
                      ? `defended ${ev.zoneName}`
                      : ev.action === "captured"
                      ? `captured ${ev.zoneName}`
                      : `is going for ${ev.zoneName}`}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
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
