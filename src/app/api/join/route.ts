import { errorResponse, readJson, setRunnerCookie } from "@/server/http";
import { joinRunner } from "@/server/world";

/**
 * Creates a runner with the chosen name. The token is returned for the phone to
 * keep (and also set as a cookie for same-site use).
 */
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const { runner, token } = joinRunner(body.name);
    await setRunnerCookie(token);
    return Response.json({ me: runner, token });
  } catch (err) {
    return errorResponse(err);
  }
}
