"use client";

import { useState } from "react";
import { Flag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RouteMap } from "@/components/paola/RouteMap";
import { SplitsTable } from "@/components/paola/SplitsTable";
import { Stat } from "@/components/paola/Stat";
import type { LatLng } from "@/data/apuPlayArea";
import { formatClock } from "@/lib/runStats";

export interface RunDraft {
  title: string;
  distanceKm: number;
  durationSec: number;
  paceStr: string;
  avgHr: number;
  captured: { name: string; areaKm2: number; from?: string }[];
  trail: LatLng[];
  splitSecs: number[];
}

/** Strava's "Save activity" step: name the run, check the numbers, then post or discard. */
export default function SaveRunScreen({
  draft,
  onSave,
  onDiscard,
}: {
  draft: RunDraft;
  onSave: (title: string) => void;
  onDiscard: () => void;
}) {
  const [title, setTitle] = useState(draft.title);

  return (
    <div className="absolute inset-0 z-30 flex animate-sheet-in flex-col bg-background pt-14">
      <div className="flex shrink-0 items-center justify-between px-2 pb-2">
        <Button variant="ghost" className="h-11 px-3 text-callout text-destructive" onClick={onDiscard}>
          <Trash2 /> Discard
        </Button>
        <span className="text-callout font-semibold">Save run</span>
        <Button className="h-11 rounded-full px-5 text-callout" onClick={() => onSave(title.trim() || draft.title)}>
          Save
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 px-4 pb-8">
          <label className="block">
            <span className="text-footnote font-medium">Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              className="mt-1.5 h-12 w-full rounded-xl border border-input bg-background px-3 text-base font-semibold outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </label>

          <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
            <RouteMap route={draft.trail} color="#FC4C02" height={190} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Stat label="Distance" value={draft.distanceKm.toFixed(2)} unit="km" size="lg" />
            <Stat label="Pace" value={draft.paceStr} unit="/km" size="lg" />
            <Stat label="Time" value={formatClock(draft.durationSec)} size="lg" />
          </div>

          <Card size="sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5 text-callout font-semibold">
                <Flag className="size-4 text-primary" /> Territory
              </CardTitle>
            </CardHeader>
            <CardContent>
              {draft.captured.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {draft.captured.map((c, i) => (
                    <Badge key={`${c.name}-${i}`} variant="outline" className="border-primary/40 bg-primary/10">
                      {c.name} · {c.areaKm2.toFixed(2)} km²
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-callout text-muted-foreground">No territory this time. Close a loop to capture the area inside.</p>
              )}
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle className="text-callout font-semibold">Splits</CardTitle>
            </CardHeader>
            <CardContent>
              <SplitsTable splitSecs={draft.splitSecs} totalKm={draft.distanceKm} color="#FC4C02" />
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}
