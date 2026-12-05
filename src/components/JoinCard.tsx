"use client";

import React, { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";

interface JoinCardProps {
  /** True while the live connection isn't ready. */
  disabled: boolean;
  runnerCount: number;
  onJoin: (name: string) => Promise<void>;
}

/** First visit: pick the name other runners will see on the map and leaderboard. */
export default function JoinCard({ disabled, runnerCount, onJoin }: JoinCardProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || disabled) return;
    setBusy(true);
    setError(null);
    try {
      await onJoin(name.trim());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 px-4 pb-3">
      <div className="flex items-start gap-3">
        <Flag className="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <h2 className="text-callout font-semibold">Join the game</h2>
          <p className="text-footnote text-muted-foreground">
            {disabled
              ? "Connecting to the live map…"
              : runnerCount > 0
              ? `${runnerCount} ${runnerCount === 1 ? "runner is" : "runners are"} claiming APU. Pick the name they'll see.`
              : "Be the first runner to claim APU. Pick the name others will see."}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Runner name"
          aria-label="Runner name"
          maxLength={24}
          autoComplete="nickname"
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface px-4 text-body outline-none focus-visible:border-primary focus-visible:bg-background"
        />
        <Button
          type="submit"
          size="lg"
          disabled={busy || disabled || name.trim().length < 2}
          className="h-11 shrink-0 rounded-full px-5 text-callout"
        >
          {busy ? "Joining…" : "Join"}
        </Button>
      </div>
      {error && (
        <p role="status" aria-live="polite" className="text-footnote font-medium text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
