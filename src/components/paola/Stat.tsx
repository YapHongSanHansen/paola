import { cn } from "@/lib/utils";

/** A Strava-style stat: caption label over a number with its unit. Sizes follow the type tokens. */
export function Stat({
  label,
  value,
  unit,
  className,
  size = "md",
}: {
  label: string;
  value: string;
  unit?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const valueSize = {
    sm: "text-callout",
    md: "text-title3",
    lg: "text-title1",
    xl: "text-metric",
  }[size];
  return (
    <div className={cn("min-w-0", className)}>
      <div className="text-caption text-muted-foreground">{label}</div>
      <div className={cn("font-semibold tabular-nums tracking-tight text-foreground", valueSize)}>
        {value}
        {unit && <span className="ml-0.5 text-[0.5em] font-medium tracking-normal text-muted-foreground">{unit}</span>}
      </div>
    </div>
  );
}
