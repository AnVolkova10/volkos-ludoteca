import { StrictMode, Suspense, lazy, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import './styles/fonts.css';
import { App } from './app/App';
import { watchKeyboard } from './app/keyboard';
import { useLightOnPage } from './app/light';
import { useRoute } from './app/router';
import { SCORED_GAMES } from './domain/score';
import './styles/global.css';

watchKeyboard();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('The root element of the app is missing.');
}

// A mini app is a page of its own: a guest who comes to play does not load the collection.
const Bleff = lazy(() => import('./screens/Bleff'));
const Scorer = lazy(() => import('./screens/Scorer'));
const Pawn = lazy(() => import('./screens/Pawn'));
const Levels = lazy(() => import('./screens/Levels'));
const Tournament = lazy(() => import('./screens/Tournament'));

/**
 * The mini apps, in the order they are tried: the first whose address matches, and that has something to show, is
 * the page. A new mini app is one more line here. Anything else is the collection.
 */
const MINI_APPS: { at: RegExp; page: (found: RegExpExecArray) => ReactNode }[] = [
  // #/bleff, and #/bleff/ABCD with a room's code.
  { at: /^\/bleff(\/|$)/, page: () => <Bleff /> },
  // #/anotador/munchkin: one player's level, gear and strength, a phone each. A page of its own, not a score sheet:
  // it goes before the scorekeepers, whose address it shares.
  { at: /^\/anotador\/munchkin$/, page: () => <Levels /> },
  // #/anotador/flip7: the scorekeeper of a game that has one. Each game is a sheet of its own.
  { at: /^\/anotador\/([a-z0-9]+)$/, page: found => { const game = SCORED_GAMES[found[1]]; return game ? <Scorer key={game.key} game={game} /> : null; } },
  // #/torneo: the tournament's editions, its people and the forms to load a play; #/torneo/T1, one edition.
  { at: /^\/torneo(\/|$)/, page: () => <Tournament /> },
  // #/peon: a solo game played on the phone. A sample: its sheet opens only with the key that travels in its link.
  { at: /^\/peon$/, page: () => <Pawn /> },
];

function Root() {
  const route = useRoute();
  useLightOnPage();
  for (const { at, page } of MINI_APPS) {
    const found = at.exec(route.path);
    const shown = found ? page(found) : null;
    if (shown) return <Suspense fallback={null}>{shown}</Suspense>;
  }
  return <App />;
}

createRoot(rootElement).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
