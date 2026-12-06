import { CalendarClock, MapPin, MessageCircle, MessagesSquare, ThumbsUp } from "lucide-react";
import { AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { RouteMap } from "@/components/paola/RouteMap";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { Stat } from "@/components/paola/Stat";
import { formatDuration } from "@/lib/runStats";
import { cn } from "@/lib/utils";
import type { OwnerId, RunActivity, RunnerFriend } from "@/types/paola";

type Runners = Record<Exclude<OwnerId, "neutral">, RunnerFriend>;

export function kudosLine(act: RunActivity, runners: Runners): string | null {
  const names = [
    ...(act.likedByMe ? ["You"] : []),
    ...(act.kudosBy ?? []).map((id) => runners[id].name.split(" ")[0]),
  ];
  if (act.kudos === 0 || names.length === 0) return null;
  const others = act.kudos - 1;
  return others > 0 ? `${names[0]} and ${others} other${others === 1 ? "" : "s"} gave kudos` : `${names[0]} gave kudos`;
}

export function ActivityCard({
  act,
  runners,
  onOpen,
  onToggleKudos,
  onChat,
}: {
  act: RunActivity;
  runners: Runners;
  onOpen: () => void;
  onToggleKudos: () => void;
  /** Opens a chat with this runner; leave out where chat isn't available. */
  onChat?: () => void;
}) {
  const runner = runners[act.runnerId];
  // Only runners we can draw: before you join there's no "you" avatar yet.
  const givers = [...(act.likedByMe ? (["you"] as const) : []), ...(act.kudosBy ?? [])]
    .filter((id) => runners[id])
    .slice(0, 3);
  const line = kudosLine(act, runners);

  return (
    <Card className="gap-3 pb-0 shadow-xs">
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2.5">
          <RunnerAvatar runner={runner} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-callout font-semibold">{runner.name}</div>
            <div className="truncate text-footnote text-muted-foreground">
              {act.timeAgo} · {runner.paceClub}
            </div>
          </div>
          {runner.status === "running" && (
            <Badge className="bg-emerald-500/15 text-emerald-700">Live</Badge>
          )}
        </div>

        <button type="button" onClick={onOpen} className="block w-full text-left cursor-pointer">
          <h3 className="text-base font-bold leading-snug">{act.title}</h3>
          {act.meetup && (
            <p className="mt-1 flex items-start gap-1.5 text-footnote text-muted-foreground">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {act.meetup}
            </p>
          )}
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <Stat label="Distance" value={act.distanceKm.toFixed(2)} unit="km" />
            <Stat label="Pace" value={act.paceStr} unit="/km" />
            <Stat label="Time" value={formatDuration(act.durationMin)} />
          </div>
        </button>

        {act.zonesCaptured.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {act.zonesCaptured.map((zone) => (
              <Badge
                key={zone}
                variant="outline"
                className="gap-1"
                style={{ borderColor: `${runner.color}66`, backgroundColor: `${runner.color}14` }}
              >
                <MapPin style={{ color: runner.color }} />
                {act.stolenFromName ? `Stole ${zone} from ${act.stolenFromName}` : `Captured ${zone}`}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <button type="button" onClick={onOpen} className="block cursor-pointer" aria-label={`Open ${act.title}`}>
        <RouteMap
          route={act.route}
          fallbackPath={act.routePath}
          color={runner.color}
          height={170}
          fillArea={act.zonesCaptured.length > 0}
        />
      </button>

      {act.photos && act.photos.length > 0 && (
        <div className="flex gap-2 px-4">
          {act.photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={onOpen}
              className="block min-w-0 flex-1 cursor-pointer overflow-hidden rounded-xl"
              aria-label={`Open photo ${i + 1} of ${act.title}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- small local photos, no optimisation needed */}
              <img src={src} alt="" loading="lazy" className="h-28 w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <CardFooter className="justify-between gap-2 border-t-0 bg-transparent pt-0 pb-3">
        <div className="flex min-w-0 items-center gap-2">
          {givers.length > 0 && (
            <AvatarGroup>
              {givers.map((id) => (
                <RunnerAvatar key={id} runner={runners[id]} size="sm" showLive={false} />
              ))}
            </AvatarGroup>
          )}
          <span className="truncate text-footnote text-muted-foreground">{line ?? "Be the first to give kudos"}</span>
        </div>
        <div className="flex shrink-0 items-center">
          {onChat && (
            <Button variant="outline" onClick={onChat} className="mr-1 h-11 rounded-full px-3.5 text-footnote">
              <MessagesSquare /> Chat
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleKudos}
            aria-pressed={act.likedByMe}
            aria-label={act.likedByMe ? "Remove kudos" : "Give kudos"}
            className={cn(act.likedByMe && "text-primary")}
          >
            <ThumbsUp className={cn(act.likedByMe && "fill-primary")} />
          </Button>
          <Button variant="ghost" size="icon" onClick={onOpen} aria-label="Comments">
            <MessageCircle />
          </Button>
          <span className="text-footnote tabular-nums text-muted-foreground">{act.kudos}</span>
        </div>
      </CardFooter>
    </Card>
  );
}
