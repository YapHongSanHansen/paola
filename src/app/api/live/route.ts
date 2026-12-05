import { connection } from "next/server";
import { subscribe } from "@/server/live";
import { getSnapshot } from "@/server/world";
import type { LiveMessage } from "@/lib/liveTypes";

/**
 * Live updates as Server-Sent Events. The first event is a full snapshot;
 * after that, every capture, new runner and finished run is pushed as it happens.
 */
export async function GET(request: Request) {
  await connection();
  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          stop(); // the browser has gone
        }
      };
      const send = (event: string, data: unknown) =>
        write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

      send("snapshot", getSnapshot());
      const unsubscribe = subscribe((msg: LiveMessage) => send(msg.type, msg.data));
      // Comments keep Cloudflare and Traefik from closing an idle connection.
      const heartbeat = setInterval(() => write(": ping\n\n"), 20_000);

      stop = () => {
        unsubscribe();
        clearInterval(heartbeat);
      };
      request.signal.addEventListener("abort", () => {
        stop();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
