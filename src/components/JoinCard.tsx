"use client";

import React, { useState } from "react";
import { Flag } from "lucide-react";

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
    <form onSubmit={submit} className="px-4 pb-2 space-y-2.5">
      <div>
        <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
          <Flag className="w-4 h-4 text-[#FC4C02]" /> Join the game
        </h2>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {runnerCount > 0
            ? `${runnerCount} ${runnerCount === 1 ? "runner is" : "runners are"} claiming APU. Pick the name they'll see.`
            : "Be the first runner to claim APU. Pick the name others will see."}
        </p>
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Runner name"
          aria-label="Runner name"
          maxLength={24}
          autoComplete="nickname"
          className="flex-1 min-w-0 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#FC4C02] focus:bg-white"
        />
        <button
          type="submit"
          disabled={busy || disabled || name.trim().length < 2}
          className="shrink-0 rounded-2xl bg-[#FC4C02] px-4 text-sm font-extrabold text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          {busy ? "Joining…" : "Join"}
        </button>
      </div>
      {error && <p className="text-[11px] font-semibold text-red-600">{error}</p>}
    </form>
  );
}
