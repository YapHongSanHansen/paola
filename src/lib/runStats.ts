/** Formatting and maths shared by the run screens, feed and profile. */

const pad = (n: number) => String(n).padStart(2, "0");

/** 0:42, 12:05 or 1:02:09. */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

/** Pace as m:ss per km from seconds-per-km. */
export function formatSecPerKm(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return "--:--";
  const r = Math.round(secPerKm);
  return `${Math.floor(r / 60)}:${pad(r % 60)}`;
}

/** Pace as m:ss per km from a total time and distance. */
export function formatPace(seconds: number, km: number): string {
  if (km < 0.05) return "--:--";
  return formatSecPerKm(seconds / km);
}

/** "5:06" -> 306 seconds. */
export function paceToSec(pace: string): number {
  const [m, s] = pace.split(":").map(Number);
  return m * 60 + (s || 0);
}

/** "32m" or "1h 04m". */
export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  return h > 0 ? `${h}h ${pad(total % 60)}m` : `${total}m`;
}

/** A rough running calorie estimate (about 1 kcal per kg per km, 65 kg runner). */
export function estimateCalories(km: number): number {
  return Math.round(km * 65);
}
