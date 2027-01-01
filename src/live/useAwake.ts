import { useEffect, useState } from 'react';

/**
 * Keeps the screen on while `on` and the page is looked at: a phone lying on the table, or held while someone reads
 * aloud, is not being touched. Says whether the browser granted it: it does so only on a secure address, and not
 * always (a low battery, an old browser). Where it does not, the phone dims as it always does.
 */
export function useAwake(on = true): boolean {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return undefined;
    let lock: WakeLockSentinel | null = null;
    let left = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const held = await navigator.wakeLock.request('screen');
        if (left) { void held.release(); return; }
        lock = held;
        setAwake(true);
        held.addEventListener('release', () => { if (!left) setAwake(false); });
      } catch { /* not allowed now: the screen sleeps as usual */ }
    };
    void ask();
    // The browser lets go of it whenever the page is hidden: it is asked for again when the page is looked at.
    document.addEventListener('visibilitychange', ask);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release().catch(() => undefined);
    };
  }, [on]);
  return on && awake;
}
