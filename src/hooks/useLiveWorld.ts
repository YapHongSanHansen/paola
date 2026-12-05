"use client";

import { useCallback, useEffect, useState } from "react";
import { apiUrl, authHeaders, clearToken, loadToken, saveToken } from "@/lib/api";
import type {
  CaptureResult,
  LiveRun,
  LiveRunner,
  RunUpload,
  TimedPoint,
  WorldSnapshot,
} from "@/lib/liveTypes";

export type LiveStatus = "connecting" | "live" | "offline";

export interface LiveWorld extends WorldSnapshot {
  status: LiveStatus;
  /** This phone's runner, once a name has been picked. */
  meId: string | null;
}

const EMPTY: LiveWorld = {
  status: "connecting",
  meId: null,
  runners: [],
  territories: [],
  events: [],
  runs: [],
};

const RECONNECT_MS = 5000;
const KEEP_EVENTS = 30;

function upsert<T extends { id: string }>(list: T[], items: T[]): T[] {
  const ids = new Set(items.map((i) => i.id));
  return [...list.filter((i) => !ids.has(i.id)), ...items];
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Server error (${res.status})`);
  return data as T;
}

/** The shared world from the PaoLa server, kept up to date as other runners play. */
export function useLiveWorld() {
  const [world, setWorld] = useState<LiveWorld>(EMPTY);

  useEffect(() => {
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const parse = <T,>(e: Event) => JSON.parse((e as MessageEvent<string>).data) as T;

    const connect = () => {
      source = new EventSource(apiUrl("/api/live"));
      source.addEventListener("snapshot", (e) => {
        const snap = parse<WorldSnapshot>(e);
        setWorld((w) => ({ ...w, status: "live", ...snap }));
      });
      source.addEventListener("runner", (e) => {
        const runner = parse<LiveRunner>(e);
        setWorld((w) => ({ ...w, runners: upsert(w.runners, [runner]) }));
      });
      source.addEventListener("territories", (e) => {
        const changed = parse<WorldSnapshot["territories"]>(e);
        setWorld((w) => ({ ...w, territories: upsert(w.territories, changed) }));
      });
      source.addEventListener("event", (e) => {
        const event = parse<WorldSnapshot["events"][number]>(e);
        setWorld((w) => ({
          ...w,
          events: [event, ...w.events.filter((x) => x.id !== event.id)].slice(0, KEEP_EVENTS),
        }));
      });
      source.addEventListener("run", (e) => {
        const run = parse<LiveRun>(e);
        setWorld((w) => ({ ...w, runs: [run, ...w.runs.filter((x) => x.id !== run.id)] }));
      });
      source.onerror = () => {
        // The browser retries dropped connections itself; if it gives up, try again later.
        const gaveUp = source?.readyState === EventSource.CLOSED;
        setWorld((w) => ({ ...w, status: gaveUp ? "offline" : "connecting" }));
        if (gaveUp && !closed) {
          source?.close();
          retry = setTimeout(connect, RECONNECT_MS);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      source?.close();
    };
  }, []);

  // Who is this phone? Ask the server about the saved token (or same-site cookie).
  useEffect(() => {
    const token = loadToken();
    fetch(apiUrl("/api/me"), { headers: authHeaders() })
      .then((res) => (res.ok ? (res.json() as Promise<{ me: LiveRunner | null }>) : null))
      .then((data) => {
        if (data?.me) {
          const me = data.me;
          setWorld((w) => ({ ...w, meId: me.id, runners: upsert(w.runners, [me]) }));
        } else if (data && token) {
          clearToken(); // the server no longer knows this token
        }
      })
      .catch(() => {
        // offline: the live connection will show the status
      });
  }, []);

  const join = useCallback(async (name: string) => {
    const { me, token } = await postJson<{ me: LiveRunner; token: string }>("/api/join", { name });
    saveToken(token);
    setWorld((w) => ({ ...w, meId: me.id, runners: upsert(w.runners, [me]) }));
  }, []);

  const submitCapture = useCallback(
    (loop: TimedPoint[], demo: boolean) => postJson<CaptureResult>("/api/captures", { loop, demo }),
    []
  );

  const submitRun = useCallback((run: RunUpload) => postJson<LiveRun>("/api/runs", run), []);

  return { world, join, submitCapture, submitRun };
}
