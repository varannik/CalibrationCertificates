/** Every configured site; workers that act across sites set row-level security to this list. */
export function allSites(): string[] {
  return (process.env.SITES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

/** Today's date in the UAE (Asia/Dubai, UTC+4, no daylight saving) as YYYY-MM-DD. */
export function todayInDubai(now = new Date()): string {
  return new Date(now.getTime() + 4 * 3600_000).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
