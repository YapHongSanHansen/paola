import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/*
 * Lets a frontend on another site (such as Vercel) call this API.
 *
 * PAOLA_ALLOWED_ORIGINS lists the sites allowed to call it, separated by
 * commas. A * matches one part of a hostname, e.g. https://paola-*.vercel.app.
 *
 * When NEXT_PUBLIC_PAOLA_API_URL is set, this deployment is frontend-only (the
 * API lives on the home server), so its own /api routes are switched off.
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "600",
};

function originPatterns(): RegExp[] {
  return (process.env.PAOLA_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean)
    .map((o) => {
      const escaped = o.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[a-z0-9-]*");
      return new RegExp(`^${escaped}$`, "i");
    });
}

export function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_PAOLA_API_URL) {
    return NextResponse.json({ error: "The PaoLa API runs on another server." }, { status: 404 });
  }

  const origin = request.headers.get("origin");
  const allowed = origin !== null && originPatterns().some((p) => p.test(origin));
  const cors: Record<string, string> = allowed
    ? { "Access-Control-Allow-Origin": origin, Vary: "Origin", ...CORS_HEADERS }
    : { Vary: "Origin" };

  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: allowed ? 204 : 403, headers: cors });
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(cors)) response.headers.set(key, value);
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
