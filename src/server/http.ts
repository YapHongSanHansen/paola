import { cookies, headers } from "next/headers";
import { InputError, runnerIdForToken } from "./world";

/** Cookie holding the runner's secret token (only a hash is stored on the server). */
export const RUNNER_COOKIE = "paola_runner";

/**
 * The runner making this request, from an `Authorization: Bearer` token
 * (works when the frontend is on another site) or the same-site cookie.
 */
export async function currentRunnerId(): Promise<string | null> {
  const auth = (await headers()).get("authorization");
  const bearer = auth?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const token = bearer ?? (await cookies()).get(RUNNER_COOKIE)?.value;
  return token ? runnerIdForToken(token) : null;
}

export async function requireRunnerId(): Promise<string> {
  const id = await currentRunnerId();
  if (!id) throw new InputError("Pick a runner name first.", 401);
  return id;
}

export async function setRunnerCookie(token: string): Promise<void> {
  (await cookies()).set(RUNNER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Reads a JSON object body (at most 512 KB). */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw new InputError("Expected JSON.", 415);
  }
  const text = await request.text();
  if (text.length > 512_000) throw new InputError("Too much data.", 413);
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
  } catch {
    // fall through
  }
  throw new InputError("Expected a JSON object.");
}

export function errorResponse(err: unknown): Response {
  if (err instanceof InputError) {
    return Response.json({ error: err.message }, { status: err.status });
  }
  console.error(err);
  return Response.json({ error: "Something went wrong on the server." }, { status: 500 });
}
