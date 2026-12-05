import type { LiveMessage } from "@/lib/liveTypes";

/*
 * Fan-out of live updates to every open /api/live connection. PaoLa runs as a
 * single server process, so an in-memory list of listeners is enough.
 */

type Listener = (msg: LiveMessage) => void;

const store = globalThis as typeof globalThis & { __paolaListeners?: Set<Listener> };
const listeners = (store.__paolaListeners ??= new Set<Listener>());

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publish(messages: LiveMessage[]): void {
  for (const msg of messages) {
    for (const listener of listeners) listener(msg);
  }
}

export function listenerCount(): number {
  return listeners.size;
}
