import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { ClientKey, ClientView } from "@/lib/chadbuddy/viewModel";
import { daysAgo } from "@/lib/chadbuddy/viewModel";
import { StatusChip } from "./StatusChip";
import { SignalBar } from "./SignalBar";
import { LedgerItemRow } from "./LedgerItemRow";

export function ClientCard({
  client,
  expanded,
  onToggle,
  onOpenThread,
}: {
  client: ClientView;
  expanded: boolean;
  onToggle: () => void;
  onOpenThread: (key: ClientKey, highlight: string[]) => void;
}) {
  const s = client.score;

  return (
    <Card
      className={cn(
        "mb-2 gap-0 p-0 ring-1 ring-border/60 last:mb-0",
        expanded && "ring-border"
      )}
    >
      <Collapsible open={expanded} onOpenChange={onToggle}>
        <CollapsibleTrigger
          className="grid w-full items-center gap-3 px-3.5 py-3 text-left"
          style={{ gridTemplateColumns: "auto minmax(0,1fr) auto auto" }}
        >
          <svg
            className="w-[9px] h-[9px] text-muted-foreground transition-transform duration-200"
            style={{ transform: expanded ? "rotate(90deg)" : undefined }}
            viewBox="0 0 9 9"
            aria-hidden="true"
          >
            <path
              d="M2.5 1L6.5 4.5L2.5 8"
              stroke="currentColor"
              strokeWidth="1.4"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <span className="flex items-baseline gap-2 flex-wrap min-w-0">
            <span className="text-sm font-semibold tracking-tight">{client.name}</span>
            <span className="id-tag">{client.handle}</span>
            <span className="basis-full text-muted-foreground text-xs overflow-hidden text-ellipsis whitespace-nowrap">
              {s.headline}
            </span>
          </span>
          <StatusChip status={s.status} />
          <span className="text-right min-w-[44px]">
            <span className="text-xl font-semibold tracking-tight tabular-nums leading-tight">
              {s.composite}
            </span>
          </span>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="pb-3.5">
            {s.signals.map((sig) => (
              <SignalBar key={sig.name} signal={sig} onCite={(ids) => onOpenThread(client.key, ids)} />
            ))}

            <div className="mt-3.5 pt-3">
              <Separator className="mb-3" />
              <span className="lbl block mb-2">open items · {client.open.length}</span>
              {client.open.length > 0 ? (
                client.open.map((entry) => (
                  <LedgerItemRow
                    key={entry.sourceMessageId + entry.text}
                    entry={entry}
                    onCite={(id) => onOpenThread(client.key, [id])}
                  />
                ))
              ) : (
                <p className="text-muted-foreground/70 text-[12.5px] py-1">
                  Nothing owed in either direction. Everything promised in this thread was delivered.
                </p>
              )}
            </div>

            {client.context.length > 0 && (
              <div className="mt-3.5 pt-3">
                <Separator className="mb-3" />
                <span className="lbl block mb-2">what they&apos;ve told you</span>
                {client.context.map((entry) => (
                  <LedgerItemRow
                    key={entry.sourceMessageId + entry.text}
                    entry={entry}
                    onCite={(id) => onOpenThread(client.key, [id])}
                  />
                ))}
              </div>
            )}

            <div className="mt-3.5 pt-3">
              <Separator className="mb-3" />
              <span className="lbl block mb-2">last message · {daysAgo(client.lastContact)} days ago</span>
              <p className="py-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="font-mono text-[9.5px] tracking-[0.06em] text-muted-foreground hover:text-foreground"
                  onClick={() => onOpenThread(client.key, [])}
                >
                  open the whole conversation →
                </Button>
              </p>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
