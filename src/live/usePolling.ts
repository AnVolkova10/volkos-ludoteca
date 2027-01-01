import { useEffect, useRef } from 'react';
import { idleFor, pollWait, stir } from './pace';

/**
 * Asks the backend again and again while the page is looked at, and at once when it is looked at again. Slower when
 * nothing has moved for a while, and not at all after an hour, until the screen is touched (pace.ts).
 *
 * `about` names what is asked about (a room's code, a table): '' asks nothing, and a new name starts over.
 * `quickest` is a floor for the wait, for a game whose numbers change a few times a minute.
 */
export function usePolling(about: string, ask: () => Promise<void>, quickest = 0) {
  // The latest `ask` is the one called: a new function on every render must not start the asking over.
  const asker = useRef(ask);
  asker.current = ask;

  useEffect(() => {
    if (!about) return undefined;
    const waitAfter = (idleMs: number) => {
      const wait = pollWait(idleMs);
      return wait === null ? null : Math.max(wait, quickest);
    };
    let stopped = false;
    let asking = false;
    let resting = false;
    let timer = 0;
    const tick = async () => {
      if (stopped || asking) return;
      window.clearTimeout(timer);
      asking = true;
      if (document.visibilityState === 'visible') await asker.current();
      asking = false;
      if (stopped) return;
      const wait = waitAfter(idleFor());
      resting = wait === null;
      if (wait !== null) timer = window.setTimeout(() => void tick(), wait);
    };
    const seen = () => { if (document.visibilityState === 'visible') { stir(); void tick(); } };
    const touched = () => {
      const slow = waitAfter(idleFor()) !== waitAfter(0);
      stir();
      if (resting || slow) void tick();
    };
    void tick();
    document.addEventListener('visibilitychange', seen);
    window.addEventListener('pointerdown', touched);
    window.addEventListener('keydown', touched);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', seen);
      window.removeEventListener('pointerdown', touched);
      window.removeEventListener('keydown', touched);
    };
  }, [about, quickest]);
}
