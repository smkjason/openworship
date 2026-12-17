/** Time left until `endsAt` (ms since epoch) as "m:ss" or "h:mm:ss", never below 0:00. */
export function formatRemaining(endsAt: number, now: number): string {
  const total = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** Parses "5", "5:00", "1:30:00" or "90s" into seconds, or null if not a duration. */
export function parseDuration(input: string): number | null {
  const text = input.trim().toLowerCase();
  const seconds = /^(?<n>\d+)\s*s$/u.exec(text)?.groups?.['n'];
  if (seconds !== undefined) {
    return Number(seconds) || null;
  }
  if (!/^\d+(?::\d{1,2}){0,2}$/u.test(text)) {
    return null;
  }
  const parts = text.split(':').map(Number);
  // A single number is minutes; otherwise the last part is seconds.
  const total =
    parts.length === 1 ? (parts[0] ?? 0) * 60 : parts.reduce((sum, part) => sum * 60 + part, 0);
  return total > 0 ? total : null;
}
