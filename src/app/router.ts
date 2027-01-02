import { useSyncExternalStore } from 'react';

// Tiny hash router: the ficha and the filter panel live in the address, so the phone's back gesture closes them.
//   #/            the collection
//   #/game/60     a game's ficha, over the collection
//   ?panel=filters   the «¿Qué jugamos?» panel
//   #/bleff       the BLEFF mini app; #/bleff/ABCD, with a room's code already typed
//   #/anotador/flip7   the scorekeeper of a game; #/anotador/munchkin, the counter of one player's level and gear
//   #/peon        a solo game played on the phone
//   #/torneo      the tournament: its editions (#/torneo/T1), its people (#/torneo/personas) and the forms to
//                 load an edition (#/torneo/edicion) or a play (#/torneo/partida)
export type Route = { path: string; params: Record<string, string> };

type HistoryState = { depth?: number } | null;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
const depth = () => ((history.state as HistoryState)?.depth ?? 0);

window.addEventListener('popstate', emit);
window.addEventListener('hashchange', emit);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

let cachedHash: string | null = null;
let cachedRoute: Route = { path: '/', params: {} };

function parse(hash: string): Route {
  if (hash === cachedHash) return cachedRoute;
  const [rawPath, query = ''] = hash.replace(/^#/, '').split('?');
  cachedHash = hash;
  // «#bleff», as one would type it, is «#/bleff».
  cachedRoute = { path: rawPath.startsWith('/') ? rawPath : `/${rawPath}`, params: Object.fromEntries(new URLSearchParams(query)) };
  return cachedRoute;
}

function format(path: string, params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const text = query.toString();
  return `#${path}${text ? `?${text}` : ''}`;
}

export function useRoute(): Route {
  return parse(useSyncExternalStore(subscribe, () => window.location.hash));
}

/** Opens something over what is on screen. `replace` swaps it for what is open (next game), without piling up. */
export function navigate(path: string, params: Record<string, string | undefined> = {}, options: { replace?: boolean } = {}) {
  const target = format(path, params);
  if (target === window.location.hash) return;
  if (options.replace) history.replaceState({ depth: depth() }, '', target);
  else history.pushState({ depth: depth() + 1 }, '', target);
  emit();
}

/** Closes what was opened from inside the app. Opened straight from a link there is nothing behind: go to `fallback`. */
export function goBack(fallback = '/') {
  if (depth() > 0) history.back();
  else navigate(fallback, {}, { replace: true });
}

export function gameIdOf(route: Route): number | null {
  const match = /^\/game\/(\d+)$/.exec(route.path);
  return match ? Number(match[1]) : null;
}
