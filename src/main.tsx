import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import { Suspense, lazy } from 'react';
import { App } from './app/App';
import { watchKeyboard } from './app/keyboard';
import { useRoute } from './app/router';
import './styles/global.css';

watchKeyboard();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('The root element of the app is missing.');
}

// A mini app is a page of its own: a guest who comes to play does not load the collection.
const Bleff = lazy(() => import('./screens/Bleff'));

function Root() {
  const route = useRoute();
  return /^\/bleff(\/|$)/.test(route.path) ? <Suspense fallback={null}><Bleff /></Suspense> : <App />;
}

createRoot(rootElement).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
