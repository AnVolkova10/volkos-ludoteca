import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import { App } from './app/App';
import { watchKeyboard } from './app/keyboard';
import './styles/global.css';

watchKeyboard();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('The root element of the app is missing.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
