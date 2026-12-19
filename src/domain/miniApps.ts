// A mini app is a page of the app made for playing one game: BLEFF with a phone each. The ficha of that game
// links to it. A game is known by the name on its box, which does not change.
const MINI_APPS: Record<string, string> = {
  BLEFF: '/bleff',
};

/** The mini app of a game, as a route of the app, or '' when it has none. */
export function miniAppOf(name: string): string {
  return MINI_APPS[name.trim().toUpperCase()] ?? '';
}
