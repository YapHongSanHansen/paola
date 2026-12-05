"use client";

import { useState } from "react";
import {
  asOfLabel,
  clientByKey,
  clients,
  footNote,
  needsAttention,
  top,
  type ClientKey,
} from "@/lib/chadbuddy/viewModel";
import { ClientCard } from "./ClientCard";
import { ConversationPane } from "./ConversationPane";

export function Dashboard() {
  const [expanded, setExpanded] = useState<Set<ClientKey>>(new Set([top.key]));
  const [thread, setThread] = useState<{ key: ClientKey; highlight: string[] } | null>(null);

  function toggle(key: ClientKey) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function openThread(key: ClientKey, highlight: string[]) {
    setThread({ key, highlight });
  }

  const summary =
    needsAttention.length === 0
      ? "All four steady"
      : `${needsAttention.length} need${needsAttention.length === 1 ? "s" : ""} you`;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 px-5 py-3.5 border-b border-border/60">
        <span className="text-[13px] font-semibold tracking-tight">Relationships</span>
        <span className="lbl">{asOfLabel}</span>
        <span className="ml-auto flex items-center gap-2">
          <span className="beacon" aria-hidden="true" />
          <span className="text-[12.5px] text-muted-foreground">{summary}</span>
        </span>
      </header>

      <div
        className="grid min-h-0 flex-1 transition-[grid-template-columns] duration-500"
        style={{ gridTemplateColumns: thread ? "minmax(0,1.02fr) minmax(0,1fr)" : "minmax(0,1fr) 0px" }}
      >
        <div className="min-w-0 overflow-y-auto overflow-x-hidden p-2.5">
          {clients.map((client) => (
            <ClientCard
              key={client.key}
              client={client}
              expanded={expanded.has(client.key)}
              onToggle={() => toggle(client.key)}
              onOpenThread={openThread}
            />
          ))}
        </div>

        {thread && (
          <ConversationPane
            client={clientByKey(thread.key)}
            highlight={thread.highlight}
            onClose={() => setThread(null)}
          />
        )}
      </div>

      <footer className="flex items-center gap-2.5 flex-wrap px-5 py-2.5 border-t border-border/60">
        <span className="lbl">{footNote}</span>
      </footer>
    </div>
  );
}
