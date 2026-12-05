import { connection } from "next/server";
import { currentRunnerId, errorResponse } from "@/server/http";
import { getRunner } from "@/server/world";

/** The runner this phone's token belongs to, or null. */
export async function GET() {
  await connection();
  try {
    const id = await currentRunnerId();
    return Response.json({ me: id ? getRunner(id) : null });
  } catch (err) {
    return errorResponse(err);
  }
}
