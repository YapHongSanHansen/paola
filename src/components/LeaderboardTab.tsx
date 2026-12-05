"use client";

import { useState } from "react";
import { Crown, Flame, Medal } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { areaKm2 } from "@/data/apuPlayArea";
import type { Territory } from "@/data/territories";
import { cn } from "@/lib/utils";
import type { OwnerId, RunnerFriend, TurfEvent } from "@/types/paola";

type RankBy = "area" | "distance";

const countTerritories = (n: number) => `${n} ${n === 1 ? "territory" : "territories"}`;
const MEDAL_COLORS = ["text-amber-500", "text-slate-400", "text-orange-700"];

interface LeaderboardTabProps {
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  territories: Territory[];
  events: TurfEvent[];
}

export default function LeaderboardTab({ runners, territories, events }: LeaderboardTabProps) {
  const [rankBy, setRankBy] = useState<RankBy>("area");

  const ranked = Object.values(runners)
    .map((r) => {
      const owned = territories.filter((t) => t.ownerId === r.id);
      return { ...r, territoryCount: owned.length, areaKm2: owned.reduce((acc, t) => acc + areaKm2(t.path), 0) };
    })
    .sort((a, b) => (rankBy === "area" ? b.areaKm2 - a.areaKm2 : b.weeklyKm - a.weeklyKm));

  const yourIndex = ranked.findIndex((r) => r.id === "you");
  const you = ranked[yourIndex];
  const ahead = you && yourIndex > 0 ? ranked[yourIndex - 1] : null;
  const gap = you && ahead ? (rankBy === "area" ? `${(ahead.areaKm2 - you.areaKm2).toFixed(2)} km²` : `${(ahead.weeklyKm - you.weeklyKm).toFixed(1)} km`) : null;

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="space-y-3 px-4 pb-6">
        <ToggleGroup
          value={[rankBy]}
          onValueChange={(v) => v[0] && setRankBy(v[0] as RankBy)}
          spacing={0}
          className="grid w-full grid-cols-2 bg-muted p-[3px]"
        >
          <ToggleGroupItem value="area" size="sm" className="aria-pressed:bg-background aria-pressed:shadow-sm">
            Territory
          </ToggleGroupItem>
          <ToggleGroupItem value="distance" size="sm" className="aria-pressed:bg-background aria-pressed:shadow-sm">
            Distance
          </ToggleGroupItem>
        </ToggleGroup>

        {/* Your standing (before you join, there's no rank yet) */}
        <Card size="sm" className="bg-primary text-primary-foreground ring-0">
          {you ? (
            <CardContent className="flex items-end justify-between gap-2">
              <div>
                <div className="text-footnote">Your rank this week</div>
                <div className="text-large font-bold leading-none tabular-nums">
                  #{yourIndex + 1}
                  <span className="text-callout font-medium"> of {ranked.length}</span>
                </div>
              </div>
              <div className="text-right text-footnote">
                {gap && ahead ? (
                  <>
                    <b className="tabular-nums">{gap}</b> behind {ahead.name.split(" ")[0]}
                  </>
                ) : (
                  "You're top of the board!"
                )}
                <div className="opacity-80">Resets Sun 11:59 PM</div>
              </div>
            </CardContent>
          ) : (
            <CardContent>
              <div className="text-callout font-semibold">You&apos;re not on the board yet</div>
              <div className="text-footnote">Pick a runner name on the Map tab, then run a loop to get ranked.</div>
            </CardContent>
          )}
        </Card>

        <Card size="sm" className="shadow-xs">
          <CardContent className="space-y-0">
            {ranked.map((runner, index) => {
              const isYou = runner.id === "you";
              return (
                <div key={runner.id}>
                  {index > 0 && <Separator className="my-2" />}
                  <div className={cn("-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1", isYou && "bg-primary/8")}>
                    <span className="flex w-6 justify-center text-footnote font-bold tabular-nums text-muted-foreground">
                      {index === 0 ? (
                        <Crown className="size-4 text-amber-500" />
                      ) : index < 3 ? (
                        <Medal className={cn("size-4", MEDAL_COLORS[index])} />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <RunnerAvatar runner={runner} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-callout font-semibold">{runner.name}</div>
                      <div className="truncate text-footnote text-muted-foreground">{runner.paceClub}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-callout font-semibold tabular-nums">
                        {rankBy === "area" ? `${runner.areaKm2.toFixed(2)} km²` : `${runner.weeklyKm.toFixed(1)} km`}
                      </div>
                      <div className="text-caption text-muted-foreground">
                        {rankBy === "area" ? countTerritories(runner.territoryCount) : `${runner.avgPace}/km avg`}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card size="sm" className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Flame className="size-4 text-primary" /> Recent captures
            </CardTitle>
            <CardDescription>Who took what around APU</CardDescription>
          </CardHeader>
          <CardContent className="space-y-0">
            {events.map((ev, i) => {
              const actor = runners[ev.actorId];
              const target = ev.targetId ? runners[ev.targetId] : null;
              return (
                <div key={ev.id}>
                  {i > 0 && <Separator className="my-2" />}
                  <div className="flex items-center gap-2 text-footnote">
                    <RunnerAvatar runner={actor} size="sm" showLive={false} />
                    <p className="min-w-0 flex-1 truncate text-muted-foreground">
                      <b className="text-foreground">{actor.name.split(" ")[0]}</b>{" "}
                      {ev.action === "stole" && target
                        ? `took ${ev.zoneName} from ${target.name.split(" ")[0]}`
                        : ev.action === "defended"
                        ? `defended ${ev.zoneName}`
                        : ev.action === "captured"
                        ? `captured ${ev.zoneName}`
                        : `is going for ${ev.zoneName}`}
                    </p>
                    <span className="shrink-0 text-caption text-muted-foreground">{ev.timeAgo}</span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}
