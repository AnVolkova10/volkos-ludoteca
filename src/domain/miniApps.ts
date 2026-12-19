// A mini app is a page of the app made for one game: BLEFF played with a phone each, or the scorekeeper of a game.
// The ficha of that game links to it. A game is known by the name on its box, which does not change.
export interface MiniApp { route: string; kind: 'play' | 'score' }

const MINI_APPS: Record<string, MiniApp> = {
  BLEFF: { route: '/bleff', kind: 'play' },
  'FLIP 7': { route: '/anotador/flip7', kind: 'score' },
  TORITO: { route: '/anotador/torito', kind: 'score' },
};

/** The mini app of a game, or null when it has none. */
export function miniAppOf(name: string): MiniApp | null {
  return MINI_APPS[name.trim().toUpperCase()] ?? null;
}
