import type { Collection, Game, Layout, Related, Value } from '../types/index.ts';

// Editing: a change shows at once and is sent behind. Until the backend confirms it, the change is kept apart and
// laid over whatever the backend last answered, so a fresh read never undoes what has not been sent yet.

/** What a save changes in a game: field ids, and the game's own name, emoji, active and relatedChecked. */
export type GameChanges = Record<string, Value>;
export type RelatedChanges = Partial<Pick<Related, 'category' | 'name' | 'year' | 'status' | 'note' | 'link' | 'order'>>;

interface SaveBase {
  /** Order of arrival: saves are sent one at a time, in this order. */
  key: number;
  id: number;
  /** waiting its turn, on its way, or refused. A refused save stops the ones behind it until it is retried or dropped. */
  state: 'waiting' | 'sending' | 'failed';
  code?: string;
  message?: string;
}
/** layout: where every box of the 3D library stands, whole. There is only one, so its id is always 0. */
export type PendingSave = (SaveBase & { kind: 'game'; changes: GameChanges }) | (SaveBase & { kind: 'related'; changes: RelatedChanges }) | (SaveBase & { kind: 'layout'; changes: Layout });

const OWN = ['name', 'emoji', 'active', 'relatedChecked'] as const;
type Own = (typeof OWN)[number];
const isOwn = (key: string): key is Own => (OWN as readonly string[]).includes(key);

export function sameValue(left: Value | undefined, right: Value | undefined): boolean {
  if (Array.isArray(left) && Array.isArray(right)) return left.length === right.length && left.every((item, index) => item === right[index]);
  return left === right;
}

/** A game's value for a key of a save: one of its own, or a field's. */
export function valueOf(game: Game, key: string): Value | undefined {
  return isOwn(key) ? game[key] : game.values[key];
}

export function applyGameChanges(game: Game, changes: GameChanges): Game {
  const next: Game = { ...game, values: { ...game.values } };
  for (const [key, value] of Object.entries(changes)) {
    if (key === 'name' || key === 'emoji') { if (typeof value === 'string') next[key] = value; }
    else if (key === 'active' || key === 'relatedChecked') { if (typeof value === 'boolean') next[key] = value; }
    else next.values[key] = value;
  }
  return next;
}

/** Only what differs from the game as it is: a save never sends a value that did not change. */
export function changedOnly(game: Game, changes: GameChanges): GameChanges {
  return Object.fromEntries(Object.entries(changes).filter(([key, value]) => !sameValue(valueOf(game, key), value)));
}

/** The collection the backend answered, with every save that is not confirmed yet laid over it, in order. */
export function overlay(collection: Collection, saves: PendingSave[]): Collection {
  if (saves.length === 0) return collection;
  let games = collection.games;
  let related = collection.related;
  for (const save of saves) {
    if (save.kind === 'game') games = games.map(game => (game.id === save.id ? applyGameChanges(game, save.changes) : game));
    else if (save.kind === 'related') related = related.map(item => (item.id === save.id ? { ...item, ...save.changes } : item));
  }
  // The newest layout not confirmed yet is the one on screen. The games stay the very same list when only it changed.
  const layout = saves.filter(save => save.kind === 'layout').at(-1)?.changes;
  return { ...collection, games, related, ...(layout ? { layout } : {}) };
}

/**
 * A new change joins the queue. When the last save is for the same thing and has not left yet, the change goes into
 * it: ten taps on a score are one request. `key` is used only when a new save is made.
 */
export function enqueue(saves: PendingSave[], kind: PendingSave['kind'], id: number, changes: GameChanges | RelatedChanges | Layout, key: number): PendingSave[] {
  const last = saves.at(-1);
  if (last && last.kind === kind && last.id === id && last.state !== 'sending') {
    // A layout is whole: the new one takes the place of the one that was waiting.
    return [...saves.slice(0, -1), { ...last, changes: kind === 'layout' ? changes : { ...last.changes, ...changes } } as PendingSave];
  }
  return [...saves, { key, kind, id, changes, state: 'waiting' } as PendingSave];
}

/** The backend confirmed a game or a related product: it replaces the one the collection had. */
export function withGame(collection: Collection, game: Game): Collection {
  return { ...collection, games: collection.games.map(item => (item.id === game.id ? game : item)) };
}
export function withRelated(collection: Collection, related: Related): Collection {
  return { ...collection, related: collection.related.map(item => (item.id === related.id ? related : item)) };
}

/** The backend gave no answer at all: nothing says whether the save arrived. */
const NO_ANSWER = ['network_error', 'request_timeout', 'http_error', 'invalid_json', 'invalid_response', 'busy'];

/**
 * Whether a save that failed is sent again by itself. Only when the backend gave no answer (it is slow now and then),
 * and only once: a save says what each value must be, so sending it twice leaves the same thing. A save the backend
 * answered "no" to is never repeated.
 */
export function retriesAlone(code: string | undefined, attempt: number): boolean {
  return attempt < 2 && NO_ANSWER.includes(code ?? '');
}

/** A number typed by hand: empty is "not loaded" (null), a comma is a decimal point, and anything else is no number. */
export function parseNumber(text: string): number | null | undefined {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return null;
  const number = Number(clean);
  return Number.isFinite(number) ? number : undefined;
}

/** One step up or down from a value, inside the field's limits. From empty, the first step is the minimum. */
export function stepNumber(value: number | null, direction: 1 | -1, limits: { min: number | null; max: number | null; step: number | null }): number {
  const step = limits.step && limits.step > 0 ? limits.step : 1;
  // A value off the steps (12 minutes, by fives) lands on the next step in that direction: 15 up, 10 down.
  const steps = value === null ? 0 : direction === 1 ? Math.floor(value / step + 1e-9) + 1 : Math.ceil(value / step - 1e-9) - 1;
  const next = value === null ? (limits.min ?? 0) : Number((steps * step).toFixed(4));
  return Math.max(limits.min ?? -Infinity, Math.min(limits.max ?? Infinity, next));
}
