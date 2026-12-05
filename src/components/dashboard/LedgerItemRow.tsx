import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dateFmt, type LedgerEntry } from "@/lib/chadbuddy/viewModel";
import { openDays } from "@/lib/chadbuddy/ledger";

export function LedgerItemRow({
  entry,
  onCite,
}: {
  entry: LedgerEntry;
  onCite: (id: string) => void;
}) {
  const open = entry.settledAt === undefined;
  const age = openDays(entry);
  const meta = open
    ? `owed by ${entry.owedBy} · open ${age} day${age === 1 ? "" : "s"} · since ${dateFmt.format(entry.openedAt)}`
    : `owed by ${entry.owedBy} · settled after ${age} day${age === 1 ? "" : "s"} by ${entry.settledByMessageId}`;

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-[3px] py-[9px] border-b border-border/60 last:border-b-0">
      <Badge
        variant="outline"
        className={cn(
          "self-start mt-0.5 rounded-md font-mono text-[9px] tracking-[0.1em] uppercase text-muted-foreground",
          open && "text-(--serious) border-(--serious)/30"
        )}
      >
        {entry.kind}
      </Badge>
      <span className="text-[12.5px]">{entry.text}</span>
      <span className="col-start-2 font-mono text-[10px] text-muted-foreground/70">{meta}</span>
      <blockquote className="col-start-2 mt-[5px] mb-0 py-1.5 px-2.5 border-l-2 border-border rounded-r-md bg-foreground/[.035] text-muted-foreground text-xs italic">
        “{entry.quote}”
      </blockquote>
      <span className="col-start-2 mt-1">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="font-mono text-[9.5px] tracking-[0.06em] text-muted-foreground hover:text-foreground"
          onClick={() => onCite(entry.sourceMessageId)}
        >
          {entry.sourceMessageId} →
        </Button>
      </span>
    </div>
  );
}
