// How long a phone waits before asking for the room again. Quick while the game moves; slower when nothing has
// changed and nobody has touched the screen for a while; and not at all after an hour, until someone touches it.
// A phone forgotten on a table must not keep asking all night: Google allows so many requests a day.
export const POLL_MS = 1800;
const MINUTE = 60_000;

/** The wait in milliseconds, or null to stop asking. `idleMs` is the time since the room changed or the screen was touched. */
export function pollWait(idleMs: number): number | null {
  if (idleMs < 3 * MINUTE) return POLL_MS;
  if (idleMs < 12 * MINUTE) return 4000;
  if (idleMs < 60 * MINUTE) return 15_000;
  return null;
}

/** Two texts that are the same once handed in: the backend takes any run of spaces or line breaks as one space. */
export function sameText(a: string, b: string): boolean {
  const plain = (text: string) => text.replace(/\s+/g, ' ').trim();
  return plain(a) === plain(b);
}
