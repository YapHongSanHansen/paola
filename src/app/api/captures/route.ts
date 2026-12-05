import { errorResponse, readJson, requireRunnerId } from "@/server/http";
import { captureLoop } from "@/server/world";

/** Checks a closed running loop and applies the capture for everyone. */
export async function POST(request: Request) {
  try {
    const runnerId = await requireRunnerId();
    const body = await readJson(request);
    return Response.json(captureLoop(runnerId, body.loop, body.demo === true));
  } catch (err) {
    return errorResponse(err);
  }
}
