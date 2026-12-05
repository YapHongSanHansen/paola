import { connection } from "next/server";
import { getDb } from "@/server/db";
import { listenerCount } from "@/server/live";

/** Health check for Docker: the server is up and the database answers. */
export async function GET() {
  await connection();
  try {
    getDb().prepare("SELECT 1").get();
    return Response.json({ ok: true, liveConnections: listenerCount() });
  } catch (err) {
    console.error(err);
    return Response.json({ ok: false }, { status: 503 });
  }
}
