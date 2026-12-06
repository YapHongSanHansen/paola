import { ArrowLeft, CalendarClock, Flag, MessagesSquare, PartyPopper, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { kudosLine } from "@/components/paola/ActivityCard";
import { RouteMap } from "@/components/paola/RouteMap";
import { RunRecap } from "@/components/paola/RunRecap";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { SplitsTable } from "@/components/paola/SplitsTable";
import { Stat } from "@/components/paola/Stat";
import { estimateCalories, formatDuration } from "@/lib/runStats";
import { cn } from "@/lib/utils";
import type { OwnerId, RunActivity, RunnerFriend } from "@/types/paola";

/** One run: map, the three numbers that matter, territory, splits. */
export function ActivityDetail({
  act,
  runners,
  justSaved = false,
  onBack,
  onToggleKudos,
  onChat,
}: {
  act: RunActivity;
  runners: Record<Exclude<OwnerId, "neutral">, RunnerFriend>;
  /** True right after you save: the run ends on a celebration (peak-end rule). */
  justSaved?: boolean;
  onBack: () => void;
  onToggleKudos: () => void;
  /** Opens a chat with this runner; leave out where chat isn't available. */
  onChat?: () => void;
}) {
  const runner = runners[act.runnerId];
  const mine = act.runnerId === "you";
  const line = kudosLine(act, runners);
  const taken = act.zonesCaptured.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center px-2 pb-1">
        <Button variant="ghost" className="h-11 gap-1 px-2 text-callout" onClick={onBack}>
          <ArrowLeft className="size-5" /> Back
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-4 px-4 pb-6">
          {justSaved && (
            <div className="flex animate-rise items-center gap-3 rounded-2xl bg-brand-50 p-4">
              <span className="flex size-12 shrink-0 animate-pop items-center justify-center rounded-2xl bg-brand-600 text-white">
                <PartyPopper className="size-6" />
              </span>
              <div>
                <div className="text-body font-bold">Nice run, {runners.you?.name.match(/\((.+)\)/)?.[1] ?? "you"}.</div>
                <div className="text-footnote text-muted-foreground">
                  {act.distanceKm.toFixed(2)} km
                  {taken > 0 ? ` and ${taken} ${taken === 1 ? "territory" : "territories"} taken.` : ". It's on your feed."}
                </div>
              </div>
            </div>
          )}

          <RunRecap
            key={act.id}
            title={act.title}
            distanceKm={act.distanceKm}
            pace={act.paceStr}
            capturedKm2={act.capturedKm2 ?? 0}
            route={act.route}
          />

          <div className="overflow-hidden rounded-2xl ring-1 ring-foreground/10">
            <RouteMap
              route={act.route}
              fallbackPath={act.routePath}
              color={runner.color}
              height={210}
              fillArea={taken > 0}
            />
          </div>

          {act.photos && act.photos.length > 0 && (
            <div className="flex gap-2">
              {act.photos.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element -- small local photos, no optimisation needed
                <img key={src} src={src} alt={`Photo from ${act.title}`} className="h-36 min-w-0 flex-1 rounded-2xl object-cover" />
              ))}
            </div>
          )}

          <div className="flex items-center gap-3">
            <RunnerAvatar runner={runner} />
            <div className="min-w-0 flex-1">
              <div className="text-callout font-semibold">{runner.name}</div>
              <div className="text-footnote text-muted-foreground">{act.timeAgo} · near APU</div>
            </div>
            {onChat && (
              <Button variant="outline" onClick={onChat} className="h-11 shrink-0 rounded-full px-4">
                <MessagesSquare /> Chat
              </Button>
            )}
          </div>

          {act.meetup && (
            <p className="flex items-start gap-2 rounded-2xl bg-surface p-3.5 text-callout">
              <CalendarClock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              {act.meetup}
            </p>
          )}

          <h2 className="text-title2 font-bold leading-tight">{act.title}</h2>

          <div className="grid grid-cols-3 gap-2">
            <Stat label="Distance" value={act.distanceKm.toFixed(2)} unit="km" size="lg" />
            <Stat label="Pace" value={act.paceStr} unit="/km" size="lg" />
            <Stat label="Time" value={formatDuration(act.durationMin)} size="lg" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Elevation" value={String(act.elevationM)} unit="m" size="sm" />
            <Stat label="Heart rate" value={act.avgHr > 0 ? String(act.avgHr) : "—"} unit={act.avgHr > 0 ? "bpm" : undefined} size="sm" />
            <Stat label="Calories" value={String(estimateCalories(act.distanceKm))} unit="kcal" size="sm" />
          </div>

          {taken > 0 && (
            <div className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
              <Flag className="size-5 shrink-0" style={{ color: runner.color }} />
              <div className="min-w-0 text-callout">
                <span className="font-semibold">{act.zonesCaptured.join(", ")}</span>
                <span className="text-muted-foreground">
                  {act.stolenFromName ? ` · taken from ${act.stolenFromName}` : " · captured"}
                </span>
              </div>
            </div>
          )}

          <Card className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-callout font-semibold">Splits</CardTitle>
            </CardHeader>
            <CardContent>
              <SplitsTable splitSecs={act.splitSecs ?? []} totalKm={act.distanceKm} color={runner.color} />
            </CardContent>
          </Card>

          {!mine || act.kudos > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-footnote text-muted-foreground">{line ?? "No kudos yet"}</span>
              {!mine && (
                <Button
                  variant={act.likedByMe ? "default" : "outline"}
                  className="h-11 shrink-0 rounded-full px-4"
                  onClick={onToggleKudos}
                  aria-pressed={act.likedByMe}
                >
                  <ThumbsUp key={String(act.likedByMe)} className={cn(act.likedByMe && "animate-pop fill-current")} />
                  {act.likedByMe ? "Kudos given" : "Give kudos"}
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  );
}
