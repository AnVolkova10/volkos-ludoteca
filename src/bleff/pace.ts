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

/**
 * A definition as the backend keeps it (apps-script/Bleff.gs, bleffSentence): one space between words, a capital
 * first letter and no full stop at the end, so nobody is told apart by how they type.
 */
export function asHandedIn(text: string): string {
  const plain = text.replace(/\s+/g, ' ').trim().replace(/[.\u2026\s]+$/, '');
  for (let index = 0; index < plain.length; index++) {
    const letter = plain.charAt(index);
    // A definition that starts with a number has no first letter to raise.
    if (letter >= '0' && letter <= '9') return plain;
    if (letter.toLowerCase() !== letter.toUpperCase()) return plain.slice(0, index) + letter.toUpperCase() + plain.slice(index + 1);
  }
  return plain;
}

/** Two texts that are the same once handed in. */
export function sameText(a: string, b: string): boolean {
  return asHandedIn(a) === asHandedIn(b);
}
