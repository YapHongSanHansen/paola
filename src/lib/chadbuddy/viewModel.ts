/**
 * Dashboard view model — one place that turns the seed threads into what the
 * UI renders. Mirrors the shape the original ChadBuddy dashboard (IIMS-Hackathon
 * repo) computed in src/main.ts, so the numbers here mean the same thing: the
 * signals are measured (src/signals.ts), the severities/composite are the
 * provisional Stage 2 stand-in (src/score.ts), and every ledger item has
 * already passed the verbatim gate (src/ledger.ts) before it gets here.
 */

import { NOW } from "./data/clock";
import type { ClientKey, SeedThread } from "./data/types";
import { threads } from "./data/threads/index";
import { ledgerFor, openEntries } from "./ledger";
import type { LedgerEntry } from "./ledger";
import type { Score } from "./score";
import { score, severityBand } from "./score";
import { windows } from "./signals";

export type { ClientKey, SeedThread, SeedMessage } from "./data/types";
export type { LedgerEntry } from "./ledger";
export type { Score, SignalScore } from "./score";
export { severityBand };

export interface ClientView {
  key: ClientKey;
  name: string;
  handle: string;
  score: Score;
  open: LedgerEntry[];
  context: LedgerEntry[];
  discarded: number;
  lastContact: number;
  thread: SeedThread;
}

export const clients: ClientView[] = threads
  .map((t) => {
    const last = t.messages[t.messages.length - 1]!;
    return {
      key: t.key,
      name: t.clientName,
      handle: t.handle,
      score: score(windows(t)),
      open: openEntries(t.key),
      context: ledgerFor(t.key).entries.filter((e) => e.kind === "disclosure"),
      discarded: ledgerFor(t.key).rejected.length,
      lastContact: Date.parse(last.at),
      thread: t,
    };
  })
  // Silent churn first — it's the case a human would never surface on their
  // own — then by how far the composite has moved.
  .sort((a, b) => Number(b.score.silent) - Number(a.score.silent) || b.score.composite - a.score.composite);

export const needsAttention = clients.filter((c) => c.score.status !== "healthy");
export const top = clients[0]!;

export const totalMessages = threads.reduce((n, t) => n + t.messages.length, 0);
export const totalDiscarded = clients.reduce((n, c) => n + c.discarded, 0);

export const daysAgo = (ms: number): number => Math.round((NOW - ms) / 86_400_000);

export const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kuala_Lumpur",
});

export const stampFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Kuala_Lumpur",
});

export const asOfLabel = `as of ${dateFmt.format(NOW)} 2026 · last 30 days vs own 90-day baseline`;

export const footNote =
  `${clients.length} clients · ${totalMessages} messages · ledger verbatim-checked, ${totalDiscarded} discarded` +
  ` · scores provisional until the stage 2 engine lands`;

export function clientByKey(key: ClientKey): ClientView {
  const c = clients.find((x) => x.key === key);
  if (!c) throw new Error(`No client view for ${key}`);
  return c;
}
