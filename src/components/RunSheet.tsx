"use client";

import { Flag, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stat } from "@/components/paola/Stat";
import { formatClock } from "@/lib/runStats";

interface RunSheetProps {
  source: "gps" | "demo";
  isPaused: boolean;
  seconds: number;
  distanceKm: number;
  paceStr: string;
  capturedKm2: number;
  capturedNames: string[];
  onPauseResume: () => void;
  onFinish: () => void;
}

/** The recording screen: three numbers you can read mid-stride, and two big buttons. */
export default function RunSheet({
  source,
  isPaused,
  seconds,
  distanceKm,
  paceStr,
  capturedKm2,
  capturedNames,
  onPauseResume,
  onFinish,
}: RunSheetProps) {
  return (
    <div className="space-y-5 px-4 pb-4">
      <div className="text-center">
        <div className="text-footnote text-muted-foreground" aria-live="polite">
          {isPaused ? "Paused" : source === "gps" ? "Recording" : "Demo lap around APU"}
        </div>
        <div className="text-metric font-bold tabular-nums tracking-tight">{formatClock(seconds)}</div>
      </div>

      <div className="grid grid-cols-2 text-center">
        <Stat label="Distance" value={distanceKm.toFixed(2)} unit="km" size="lg" />
        <Stat label="Avg pace" value={paceStr} unit="/km" size="lg" />
      </div>

      {capturedNames.length > 0 && (
        <div className="flex items-center justify-center gap-2 text-footnote">
          <Flag className="size-4 text-primary" />
          <span className="font-semibold">
            {capturedNames.length} {capturedNames.length === 1 ? "territory" : "territories"} · {capturedKm2.toFixed(2)} km²
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" className="h-14 rounded-full text-callout" onClick={onPauseResume}>
          {isPaused ? <><Play className="fill-current" /> Resume</> : <><Pause /> Pause</>}
        </Button>
        <Button className="h-14 rounded-full text-callout" onClick={onFinish}>
          <Flag /> Finish
        </Button>
      </div>
    </div>
  );
}
