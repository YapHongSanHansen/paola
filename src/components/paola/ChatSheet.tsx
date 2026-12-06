"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhoneSheet } from "@/components/paola/PhoneSheet";
import { RunnerAvatar } from "@/components/paola/RunnerAvatar";
import { cn } from "@/lib/utils";
import type { RunnerFriend } from "@/types/paola";

export interface ChatMessage {
  id: number;
  from: "me" | "them";
  text: string;
}

/**
 * A one-to-one chat with a runner from the feed, so a newcomer can ask
 * "can I join?" instead of posting to strangers. Starter questions remove the
 * blank-page problem; `typing` shows while a reply is on its way.
 */
export function ChatSheet({
  runner,
  meetup,
  messages,
  typing,
  starters,
  onSend,
  onClose,
}: {
  runner: RunnerFriend;
  /** When and where they usually run, shown at the top. */
  meetup?: string;
  messages: ChatMessage[];
  typing: boolean;
  starters: string[];
  onSend: (text: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const firstName = runner.name.split(" ")[0];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing]);

  function send(text: string) {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setDraft("");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    send(draft);
  }

  return (
    <PhoneSheet
      title={runner.name}
      eyebrow="Chat"
      onClose={onClose}
      footer={
        <form onSubmit={submit} className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${firstName}`}
            aria-label={`Message ${firstName}`}
            className="h-11 min-w-0 flex-1 rounded-full border border-border bg-surface px-4 text-body outline-none focus-visible:border-primary focus-visible:bg-background"
          />
          <Button type="submit" size="icon-lg" disabled={!draft.trim()} aria-label="Send" className="size-11 rounded-full">
            <SendHorizontal className="size-5" />
          </Button>
        </form>
      }
    >
      <div className="space-y-3 pb-2">
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <RunnerAvatar runner={runner} showLive={false} />
          <div className="min-w-0">
            <div className="truncate text-callout font-semibold">{runner.paceClub}</div>
            {meetup && <div className="text-footnote text-muted-foreground">{meetup}</div>}
          </div>
        </div>

        <div role="log" aria-live="polite" className="space-y-2">
          {messages.map((m) => (
            <div key={m.id} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
              <p
                className={cn(
                  "max-w-[80%] animate-rise rounded-2xl px-3.5 py-2 text-callout",
                  m.from === "me" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted"
                )}
              >
                {m.text}
              </p>
            </div>
          ))}
          {typing && <p className="text-footnote text-muted-foreground">{firstName} is typing…</p>}
        </div>

        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-footnote text-muted-foreground">New here? Start with one of these:</p>
            <div className="flex flex-wrap gap-2">
              {starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="min-h-11 cursor-pointer rounded-full border border-border bg-background px-3.5 py-2 text-left text-footnote font-medium transition hover:bg-muted"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
    </PhoneSheet>
  );
}
