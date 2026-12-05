import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { severityBand, type SignalScore } from "@/lib/chadbuddy/viewModel";

function signed(n: number | null): string {
  if (n === null) return "—";
  return `${n > 0 ? "+" : ""}${n}%`;
}

const BAND_COLOR: Record<ReturnType<typeof severityBand>, string> = {
  none: "var(--good)",
  mild: "var(--warning)",
  bad: "var(--serious)",
  gone: "var(--critical)",
};

export function SignalBar({
  signal,
  onCite,
}: {
  signal: SignalScore;
  onCite: (ids: string[]) => void;
}) {
  const band = severityBand(signal.severity);
  const color = BAND_COLOR[band];
  const width = Math.round(signal.severity * 100);

  return (
    <div className="py-[9px]">
      <Separator className="mb-[9px]" />
      <div className="flex items-baseline gap-2.5 mb-[7px]">
        <span className="text-[12.5px]">{signal.label}</span>
        <span className="ml-auto font-mono text-[11px] tabular-nums text-muted-foreground">
          <b className="font-medium text-foreground">{signal.recent}</b> vs{" "}
          {signal.baseline} · {signed(signal.changePct)}
        </span>
      </div>
      <Progress
        value={width}
        style={{ "--c": color } as CSSProperties}
        className="h-1.5 [&_[data-slot=progress-track]]:bg-(--c)/16 [&_[data-slot=progress-indicator]]:bg-(--c) [&_[data-slot=progress-indicator]]:transition-[width] [&_[data-slot=progress-indicator]]:duration-500"
        aria-label={`${signal.label}: ${signal.recent} in the last 30 days against a baseline of ${signal.baseline}`}
      />
      <div className="flex items-center gap-2 flex-wrap mt-[7px]">
        <span className="id-tag">{signal.note}</span>
        {signal.evidence.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="font-mono text-[9.5px] tracking-[0.06em] text-muted-foreground hover:text-foreground"
            onClick={() => onCite(signal.evidence)}
          >
            {signal.evidence.length} message{signal.evidence.length === 1 ? "" : "s"} →
          </Button>
        )}
      </div>
    </div>
  );
}
