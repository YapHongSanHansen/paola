import { formatSecPerKm } from "@/lib/runStats";

/** Strava's splits table: one row per km, with a bar that's longer for faster kms. */
export function SplitsTable({
  splitSecs,
  totalKm,
  color,
}: {
  splitSecs: number[];
  totalKm: number;
  color: string;
}) {
  if (splitSecs.length === 0) {
    return <p className="text-footnote text-muted-foreground">Run at least 1 km to see splits.</p>;
  }
  const full = Math.floor(totalKm);
  // Pace per km for each row, so a partial last km is compared fairly.
  const paces = splitSecs.map((s, i) => (i < full ? s : s / Math.max(totalKm - full, 0.01)));
  const fastest = Math.min(...paces);
  const slowest = Math.max(...paces);

  return (
    <div className="text-footnote">
      <div className="grid grid-cols-[2.5rem_3.5rem_1fr] gap-2 pb-1.5 text-caption text-muted-foreground">
        <span>Km</span>
        <span>Pace</span>
        <span />
      </div>
      <div className="space-y-1">
        {paces.map((pace, i) => {
          const partial = i >= full;
          const t = slowest === fastest ? 1 : (slowest - pace) / (slowest - fastest);
          return (
            <div key={i} className="grid grid-cols-[2.5rem_3.5rem_1fr] items-center gap-2">
              <span className="tabular-nums text-muted-foreground">
                {partial ? (totalKm - full).toFixed(1) : i + 1}
              </span>
              <span className="font-semibold tabular-nums">{formatSecPerKm(pace)}</span>
              <span className="h-3 rounded-sm bg-muted">
                <span
                  className="block h-full rounded-sm"
                  style={{ width: `${40 + t * 60}%`, backgroundColor: color, opacity: pace === fastest ? 1 : 0.55 }}
                />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
