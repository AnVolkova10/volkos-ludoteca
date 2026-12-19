import { useEffect } from 'react';

// A mini app can wear the colours of its game. The theme is a name on the page's root, which the stylesheet turns
// into the app's own variables (src/styles/global.css), and the colour of the browser's bar. Leaving the mini app
// gives both back.
export function useTheme(name: string | null, barColour: string) {
  useEffect(() => {
    if (!name) return undefined;
    const root = document.documentElement;
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const before = bar?.content ?? '';
    root.dataset.theme = name;
    if (bar) bar.content = barColour;
    return () => {
      delete root.dataset.theme;
      if (bar) bar.content = before;
    };
  }, [name, barColour]);
}
