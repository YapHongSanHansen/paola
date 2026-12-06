"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ActivityCard } from "@/components/paola/ActivityCard";
import { WEEKLY_GOAL_KM } from "@/data/mockData";
import { cn } from "@/lib/utils";
import type { OwnerId, RunActivity, RunnerFriend } from "@/types/paola";

interface FeedTabProps {
  activities: RunActivity[];
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  onToggleKudos: (activityId: string) => void;
  onOpenActivity: (activityId: string) => void;
  onOpenRun: () => void;
  /** Opens a chat with a runner. */
  onChat?: (runnerId: string) => void;
  /** Whether you can chat with this runner. */
  canChat?: (runnerId: string) => boolean;
}

/** Your week at the top, then everyone's runs. Nothing else competes with them. */
export default function FeedTab({
  activities,
  runners,
  onToggleKudos,
  onOpenActivity,
  onOpenRun,
  onChat,
  canChat,
}: FeedTabProps) {
  const [scope, setScope] = useState<"following" | "you">("following");
  // Before you join there's no "you" yet, so your week starts at 0.
  const weeklyKm = runners.you?.weeklyKm ?? 0;
  const shown = scope === "you" ? activities.filter((a) => a.runnerId === "you") : activities;
  const goalPct = Math.min(100, Math.round((weeklyKm / WEEKLY_GOAL_KM) * 100));

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="space-y-4 px-4 pb-6">
        <section className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-footnote text-muted-foreground">This week</span>
            <span className="text-footnote text-muted-foreground">Goal {WEEKLY_GOAL_KM} km</span>
          </div>
          <div className="text-large font-bold tabular-nums tracking-tight">
            {weeklyKm.toFixed(1)}
            <span className="text-title3 font-medium text-muted-foreground"> km</span>
          </div>
          <Progress value={goalPct} aria-label={`${goalPct}% of weekly goal`} className="[&_[data-slot=progress-indicator]]:bg-brand [&_[data-slot=progress-track]]:h-2" />
        </section>

        <div role="tablist" aria-label="Whose runs" className="flex gap-6 border-b border-border">
          {(["following", "you"] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={scope === id}
              onClick={() => setScope(id)}
              className={cn(
                "-mb-px h-11 cursor-pointer border-b-2 text-callout transition",
                scope === id ? "border-primary font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {id === "following" ? "Following" : "You"}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="space-y-3 py-10 text-center">
            <p className="text-callout text-muted-foreground">Your runs will show up here.</p>
            <Button className="h-11 rounded-full px-5" onClick={onOpenRun}>
              Record your first run
            </Button>
          </div>
        ) : (
          shown.map((act) => (
            <ActivityCard
              key={act.id}
              act={act}
              runners={runners}
              onOpen={() => onOpenActivity(act.id)}
              onToggleKudos={() => onToggleKudos(act.id)}
              onChat={onChat && canChat?.(act.runnerId) ? () => onChat(act.runnerId) : undefined}
            />
          ))
        )}
      </div>
    </ScrollArea>
  );
}
