import { useEffect, useSyncExternalStore } from 'react';
import { usePrefs, type LightChoice } from '@/store/usePrefs';

// The app by day and by night. It follows the device until someone touches the button; from then on it is what was
// chosen there, and choosing again what the device says gives the choice back to the device. The light is a name on
// the page's root (`data-light`), which the stylesheet turns into colours; index.html sets it before the first paint.
// The mini apps that wear the colours of their game do not change with it.

export type Light = 'day' | 'night';

/** The colour of the browser's bar in each light: the page's own. */
const BAR: Record<Light, string> = { day: '#e3e9f4', night: '#0d1638' };

const query = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: light)') : null);
const watch = (changed: () => void) => { const media = query(); media?.addEventListener('change', changed); return () => media?.removeEventListener('change', changed); };
const ofDevice = (): Light => (query()?.matches ? 'day' : 'night');

/** The light there is, from what was chosen and what the device says. */
export const lightOf = (choice: LightChoice, device: Light): Light => (choice === 'auto' ? device : choice);

/** What is kept when that light is asked for: nothing of its own when it is what the device says already. */
export const choiceFor = (wanted: Light, device: Light): LightChoice => (wanted === device ? 'auto' : wanted);

/** The light of the page, and the way to change it. */
export function useLight(): { light: Light; toggle: () => void } {
  const choice = usePrefs(state => state.light);
  const setLight = usePrefs(state => state.setLight);
  const device = useSyncExternalStore(watch, ofDevice, () => 'night' as Light);
  const light = lightOf(choice, device);
  return { light, toggle: () => setLight(choiceFor(light === 'day' ? 'night' : 'day', device)) };
}

/** Keeps the page's root and the browser's bar in the light there is. Once, at the top of the app. */
export function useLightOnPage() {
  const { light } = useLight();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.light = light;
    // A mini app in the colours of its game has set the bar itself, and gives it back when it is left.
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (bar && !root.dataset.theme) bar.content = BAR[light];
  }, [light]);
}
