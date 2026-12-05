"use client";

import { useState } from "react";
import { ChevronRight, Flame, HeartPulse } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { RunRecap } from "@/components/paola/RunRecap";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { Stat } from "@/components/paola/Stat";
import { areaKm2 } from "@/data/apuPlayArea";
import { PERSONAL_BESTS, PROFILE_STATS, THIS_WEEK_KM, WEEKLY_GOAL_KM } from "@/data/mockData";
import type { Territory } from "@/data/territories";
import { cn } from "@/lib/utils";
import type { RunActivity, RunnerFriend } from "@/types/paola";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const TODAY = 6; // the prototype's "today" is Sunday
const RANGES = [
  { id: "week", label: "Week" },
  { id: "year", label: "Year" },
  { id: "all", label: "All time" },
] as const;

/** You: your goal, your totals, your bests, your ground. */
export default function ProfileTab({
  you,
  activities,
  onOpenActivity,
  territories,
  extraTodayKm,
  onOpenCare,
}: {
  you: RunnerFriend;
  activities: RunActivity[];
  onOpenActivity: (id: string) => void;
  territories: Territory[];
  /** Km from runs saved this session, added to today's bar and the totals. */
  extraTodayKm: number;
  onOpenCare: () => void;
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("week");
  const week = THIS_WEEK_KM.map((km, i) => (i === TODAY ? km + extraTodayKm : km));
  const weekMax = Math.max(...week, 1);
  const goalPct = Math.min(100, Math.round((you.weeklyKm / WEEKLY_GOAL_KM) * 100));
  const left = Math.max(0, WEEKLY_GOAL_KM - you.weeklyKm);
  const mine = territories.filter((t) => t.ownerId === "you");
  const mineKm2 = mine.reduce((s, t) => s + areaKm2(t.path), 0);

  const totals = {
    week: { km: you.weeklyKm, runs: week.filter((k) => k > 0).length },
    year: { km: PROFILE_STATS.yearKm + extraTodayKm, runs: PROFILE_STATS.yearRuns },
    all: { km: PROFILE_STATS.allTimeKm + extraTodayKm, runs: PROFILE_STATS.allTimeRuns },
  }[range];

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="space-y-4 px-4 pb-6">
        <div className="flex items-center gap-3">
          <RunnerAvatar runner={you} size="lg" className="size-16" />
          <div className="min-w-0 flex-1">
            <div className="text-title3 font-bold">{you.name}</div>
            <div className="text-footnote text-muted-foreground">
              {PROFILE_STATS.following} following · {PROFILE_STATS.followers} followers
            </div>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-footnote font-semibold text-brand-700">
            <Flame className="size-4" aria-hidden /> {you.streakDays} days
          </span>
        </div>

        <Card className="shadow-xs">
          <CardContent className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-callout font-semibold">Weekly goal</span>
              <span className="text-footnote text-muted-foreground">
                {left > 0 ? `${left.toFixed(1)} km to go` : "Done. Nice work!"}
              </span>
            </div>
            <Progress value={goalPct} aria-label={`${goalPct}% of weekly goal`} className="[&_[data-slot=progress-indicator]]:bg-brand [&_[data-slot=progress-track]]:h-2" />
            <div className="grid grid-cols-7 gap-2" aria-label="This week's runs">
              {week.map((km, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className="flex h-12 w-full items-end">
                    <div
                      className={cn("w-full rounded-md", km > 0 ? "bg-brand" : "bg-muted")}
                      style={{ height: km > 0 ? `${Math.max(16, (km / weekMax) * 100)}%` : "4px" }}
                      title={km > 0 ? `${km.toFixed(1)} km` : "Rest day"}
                    />
                  </div>
                  <span className={cn("text-caption", i === TODAY ? "font-bold text-primary" : "text-muted-foreground")}>{DAYS[i]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="space-y-4">
            <div role="radiogroup" aria-label="Totals for" className="grid grid-cols-3 rounded-full bg-muted p-1">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={range === r.id}
                  onClick={() => setRange(r.id)}
                  className={cn(
                    "h-9 cursor-pointer rounded-full text-footnote font-medium transition",
                    range === r.id ? "bg-background font-semibold shadow-sm" : "text-muted-foreground"
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Distance" value={totals.km.toFixed(range === "week" ? 1 : 0)} unit="km" />
              <Stat label="Runs" value={String(totals.runs)} />
              <Stat label="Avg pace" value={you.avgPace} unit="/km" />
            </div>
          </CardContent>
        </Card>

        {activities.some((a) => a.runnerId === "you") && (
          <section className="space-y-2">
            <h3 className="px-1 text-callout font-semibold">Run history</h3>
            {activities
              .filter((a) => a.runnerId === "you")
              .map((a) => (
                <RunRecap
                  key={a.id}
                  title={a.title}
                  distanceKm={a.distanceKm}
                  pace={a.paceStr}
                  capturedKm2={a.capturedKm2 ?? 0}
                  route={a.route}
                  autoPlay={false}
                  onOpen={() => onOpenActivity(a.id)}
                />
              ))}
          </section>
        )}

        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="text-callout font-semibold">Best efforts</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-x-3 gap-y-3">
            {PERSONAL_BESTS.map((pb) => (
              <Stat key={pb.label} label={pb.label} value={pb.time} size="sm" />
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-baseline justify-between text-callout font-semibold">
              <span>Your territory</span>
              <span className="text-footnote font-normal tabular-nums text-muted-foreground">{mineKm2.toFixed(2)} km²</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {mine.length === 0 && <p className="text-callout text-muted-foreground">Run a loop to claim your first piece of APU.</p>}
            {mine.map((t, i) => (
              <div key={t.id}>
                {i > 0 && <Separator className="my-2.5" />}
                <div className="flex items-center justify-between text-callout">
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{areaKm2(t.path).toFixed(2)} km²</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <button
          type="button"
          onClick={onOpenCare}
          className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl bg-care-soft px-4 text-left text-care transition hover:bg-care-soft/70"
        >
          <HeartPulse className="size-5 shrink-0" />
          <span className="flex-1">
            <span className="block text-callout font-semibold">Care Hub</span>
            <span className="block text-footnote">Check in, find a run crew, or talk to someone</span>
          </span>
          <ChevronRight className="size-5 shrink-0" />
        </button>
      </div>
    </ScrollArea>
  );
}
