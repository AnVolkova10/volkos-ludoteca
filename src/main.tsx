import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import { Suspense, lazy } from 'react';
import { App } from './app/App';
import { watchKeyboard } from './app/keyboard';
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

function Root() {
  const route = useRoute();
  if (/^\/bleff(\/|$)/.test(route.path)) return <Suspense fallback={null}><Bleff /></Suspense>;
  // #/anotador/flip7: the scorekeeper of a game that has one.
  const scored = SCORED_GAMES[/^\/anotador\/([a-z0-9]+)$/.exec(route.path)?.[1] ?? ''];
  if (scored) return <Suspense fallback={null}><Scorer key={scored.key} game={scored} /></Suspense>;
  // #/peon: a solo game played on the phone. A sample: nothing in the collection links to it.
  if (route.path === '/peon') return <Suspense fallback={null}><Pawn /></Suspense>;
  // #/niveles: a counter for one player's level, gear and strength. Nothing in the collection links to it yet.
  if (route.path === '/niveles') return <Suspense fallback={null}><Levels /></Suspense>;
  return <App />;
}

createRoot(rootElement).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
