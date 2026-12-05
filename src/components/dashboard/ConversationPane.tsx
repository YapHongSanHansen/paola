"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { stampFmt, type ClientView } from "@/lib/chadbuddy/viewModel";

export function ConversationPane({
  client,
  highlight,
  onClose,
}: {
  client: ClientView;
  highlight: string[];
  onClose: () => void;
}) {
  const paneRef = useRef<HTMLDivElement>(null);
  const lit = new Set(highlight);
  const dimming = lit.size > 0;

  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const anchorId = highlight[0] ?? client.thread.messages[client.thread.messages.length - 1]?.externalId;
    if (!anchorId) return;
    const anchor = pane.querySelector<HTMLElement>(`[data-mid="${anchorId}"]`);
    if (!anchor) return;
    pane.scrollTop = anchor.offsetTop - pane.clientHeight / 2 + anchor.clientHeight / 2;
    // Re-anchor whenever the client or the highlighted citation changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.key, highlight.join(",")]);

  return (
    <div
      ref={paneRef}
      className="min-w-0 overflow-y-auto overflow-x-hidden border-l border-border/60"
    >
      <div className="sticky top-0 z-10 flex items-center gap-2.5 px-3.5 py-[11px] border-b border-border/60 bg-popover backdrop-blur-xl">
        <span className="text-[12.5px] font-semibold">{client.name}</span>
        <span className="id-tag">{client.thread.messages.length} messages</span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="ml-auto rounded-md text-muted-foreground"
          aria-label="Close conversation"
          onClick={onClose}
        >
          <X className="size-3.5" />
        </Button>
      </div>
      <div className="px-3.5 py-3 pb-5 flex flex-col gap-2.5">
        {client.thread.messages.map((m) => {
          const isLit = lit.has(m.externalId);
          const isDim = dimming && !isLit;
          return (
            <div
              key={m.externalId}
              className={cn("max-w-[84%]", m.from === "advisor" && "self-end")}
              data-mid={m.externalId}
            >
              <div className="msg-bubble" data-from={m.from} data-lit={isLit} style={isDim ? { opacity: 0.38 } : undefined}>
                {m.text}
              </div>
              <div
                className={cn(
                  "flex gap-2 items-baseline mt-1 mx-0.5",
                  m.from === "advisor" && "justify-end"
                )}
              >
                <span className="id-tag">{m.externalId}</span>
                <span className="id-tag">{stampFmt.format(Date.parse(m.at))}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
