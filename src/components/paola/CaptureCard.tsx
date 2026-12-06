import { Flag, Swords, TicketPercent, Timer } from "lucide-react";

export type RunMoment =
  | { kind: "capture"; id: number; title: string; detail: string }
  | { kind: "split"; id: number; title: string; detail: string }
  | { kind: "battle"; id: number; title: string; detail: string }
  | { kind: "perk"; id: number; title: string; detail: string };

/**
 * The run's peak moments (peak-end rule). A territory capture gets a big,
 * springy card; a finished km gets a quieter pill so it never competes.
 */
export function RunMomentCard({ moment }: { moment: RunMoment | null }) {
  if (!moment) return null;
  if (moment.kind === "split") {
    return (
      <div key={moment.id} role="status" className="absolute inset-x-0 top-24 z-30 flex animate-toast-in justify-center px-4">
        <div className="flex items-center gap-2 rounded-full bg-background/95 px-3.5 py-2 text-footnote shadow-lg ring-1 ring-foreground/10">
          <Timer className="size-4 text-primary" />
          <b className="font-semibold">{moment.title}</b>
          <span className="tabular-nums text-muted-foreground">{moment.detail}</span>
        </div>
      </div>
    );
  }
  return (
    <div key={moment.id} role="status" className="absolute inset-x-4 top-24 z-30 animate-pop">
      <div className="flex items-center gap-3 rounded-3xl bg-brand-600 p-3.5 pr-4 text-white shadow-[0_12px_32px_rgba(214,63,0,0.4)]">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
          {moment.kind === "battle" ? (
            <Swords className="size-6" />
          ) : moment.kind === "perk" ? (
            <TicketPercent className="size-6" />
          ) : (
            <Flag className="size-6" />
          )}
        </span>
        <div className="min-w-0">
          <div className="text-body font-bold leading-tight">{moment.title}</div>
          <div className="text-footnote text-white/90">{moment.detail}</div>
        </div>
      </div>
    </div>
  );
}
