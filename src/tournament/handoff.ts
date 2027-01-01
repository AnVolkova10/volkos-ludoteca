import { nonce, stored, store } from '@/live/kept';

// A game kept by a scorekeeper, on its way to the tournament. The scorekeeper leaves it here and opens the form of a
// play, which reads it: who played, what each one scored, and the sheet it was kept on.

/** `identity` names one game of one scorekeeper: sent twice, it is the same play, which the second time is corrected. */
export interface Handoff { identity: string; source: string; gameName: string; players: string[]; scores: number[]; sheet: string }
/** What this device remembers of a game it sent: the number it was sent with, and the play it became. */
export interface Sent { token: string; playId?: string }

const HANDOFF_KEY = 'volkoteca:tournament:handoff';
const SENT_KEY = 'volkoteca:tournament:sent';
/** How many games are remembered: the oldest are forgotten. */
const REMEMBERED = 40;

function isHandoff(value: unknown): value is Handoff {
  if (typeof value !== 'object' || value === null) return false;
  const { identity, source, gameName, players, scores, sheet } = value as Record<string, unknown>;
  return typeof identity === 'string' && typeof source === 'string' && typeof gameName === 'string' && typeof sheet === 'string'
    && Array.isArray(players) && players.every(name => typeof name === 'string')
    && Array.isArray(scores) && scores.length === players.length && scores.every(score => typeof score === 'number' && Number.isFinite(score));
}

/** The scorekeeper leaves its game for the form of a play. It lasts while the tab lives. */
export function handOver(handoff: Handoff) {
  try { sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(handoff)); } catch { /* storage unavailable: the form will say there is nothing to add */ }
}

/** The game a scorekeeper left, or null. */
export function handedOver(): Handoff | null {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) ?? 'null');
    return isHandoff(kept) ? kept : null;
  } catch { return null; }
}

const allSent = (): Record<string, Sent> => stored<Record<string, Sent>>(SENT_KEY) ?? {};

/** What this device remembers of that game, or undefined when it never sent it. */
export const sentOf = (identity: string): Sent | undefined => allSent()[identity];

/** The number a game is sent with: the one it already has, or a new one, remembered from now on. */
export function tokenOf(identity: string): string {
  const sent = allSent();
  if (sent[identity]) return sent[identity].token;
  const token = nonce();
  // An object keeps the order its keys were added in: the last ones are the newest.
  store(SENT_KEY, Object.fromEntries([...Object.entries(sent), [identity, { token }]].slice(-REMEMBERED)));
  return token;
}

/** That game became this play: sent again, it corrects it. */
export function rememberPlay(identity: string, playId: string) {
  const sent = allSent();
  store(SENT_KEY, { ...sent, [identity]: { token: sent[identity]?.token ?? nonce(), playId } });
}
