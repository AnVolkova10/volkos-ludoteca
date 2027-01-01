// What every mini app played on several phones shares (BLEFF's room, the table of MUNCHKIN's counter): the pace at
// which a phone asks its backend again.
//
// Quick while the game moves; slower when nothing has changed and nobody has touched the screen for a while; and not
// at all after an hour, until someone touches it. A phone forgotten on a table must not keep asking all night:
// Google allows so many requests a day.
export const POLL_MS = 1800;
const MINUTE = 60_000;

/** The wait in milliseconds, or null to stop asking. `idleMs` is the time since the game changed or the screen was touched. */
export function pollWait(idleMs: number): number | null {
  if (idleMs < 3 * MINUTE) return POLL_MS;
  if (idleMs < 12 * MINUTE) return 4000;
  if (idleMs < 60 * MINUTE) return 15_000;
  return null;
}

// When the game last changed or the screen was last touched. One mini app is open at a time, so one count is enough.
let stirredAt = Date.now();
export const stir = () => { stirredAt = Date.now(); };
export const idleFor = () => Date.now() - stirredAt;
