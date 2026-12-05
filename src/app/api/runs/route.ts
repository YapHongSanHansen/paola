import { errorResponse, readJson, requireRunnerId } from "@/server/http";
import { recordRun } from "@/server/world";

/** Saves a finished run so it shows in everyone's feed and the distance ranking. */
export async function POST(request: Request) {
  try {
    const runnerId = await requireRunnerId();
    const body = await readJson(request);
    return Response.json(recordRun(runnerId, body));
  } catch (err) {
    return errorResponse(err);
  }
}
