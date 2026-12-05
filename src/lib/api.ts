/*
 * Where the browser finds the PaoLa API.
 *
 * - Empty (default): the API is on the same site, as in local development or
 *   when the home server serves the whole app.
 * - Set NEXT_PUBLIC_PAOLA_API_URL (e.g. https://paola-api.example.com) when the
 *   frontend is hosted elsewhere, such as Vercel, and the API runs on the home server.
 */
export const API_URL = (process.env.NEXT_PUBLIC_PAOLA_API_URL ?? "").replace(/\/+$/, "");

export const apiUrl = (path: string) => `${API_URL}${path}`;

// The runner's secret token, kept on this phone. It's sent as a Bearer token,
// which works across sites (unlike cookies, which Safari blocks between sites).
const TOKEN_KEY = "paola.runnerToken";

export function loadToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // private mode: the runner is remembered for this visit only
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // nothing to clear
  }
}

export function authHeaders(): Record<string, string> {
  const token = loadToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
