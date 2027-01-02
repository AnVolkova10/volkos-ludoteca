import { create } from 'zustand';
import { NO_FILTERS, type Filters, type SortKey } from '@/domain/filters';
import { browserLang } from '@/domain/lang';
import type { Lang } from '@/types';

// What each device remembers: the language, the view and the order.
const PREFS_KEY = 'volkoteca:prefs:v1';

/** space: the library in 3D. visual: the shelf, in 2D. text: the list. */
export type View = 'space' | 'visual' | 'text';
const VIEWS: View[] = ['space', 'visual', 'text'];

/**
 * `viewChosen`: someone picked the view on this device. Until then each device opens the one that suits it.
 * `langChosen`: someone touched EN or ES on this device. Until then the app speaks the browser's language.
 */
/** Day or night as chosen on this device; `auto` follows what the device says. */
export type LightChoice = 'auto' | 'day' | 'night';

type Saved = { lang: Lang; langChosen: boolean; view: View; viewChosen: boolean; sort: SortKey; light: LightChoice; hideKeeper: boolean };

/** A computer (a mouse, something to pass over a box with) opens in 3D; a phone, on the shelf. */
export function suitedView(): View {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'space' : 'visual';
}

const SORTS: SortKey[] = ['number', 'name', 'score', 'replay', 'minutes', 'complexity'];

function deviceLang(): Lang {
  if (typeof navigator === 'undefined') return 'es';
  return browserLang(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

// A link can say how to open: ?view=text&lang=es.
function fromAddress(saved: Saved): Saved {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  const lang = params.get('lang');
  return {
    ...saved,
    view: VIEWS.includes(view as View) ? (view as View) : saved.view,
    // A link that names a language opens in it, without making it this device's choice.
    lang: lang === 'en' || lang === 'es' ? lang : saved.lang,
  };
}

function readPrefs(): Saved {
  return fromAddress(readSaved());
}

function readSaved(): Saved {
  const fallback: Saved = { lang: deviceLang(), langChosen: false, view: suitedView(), viewChosen: false, sort: 'number', light: 'auto', hideKeeper: false };
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Saved> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      // A language saved before it could be chosen was only the one of the first visit: the browser's is used.
      lang: parsed.langChosen === true && (parsed.lang === 'en' || parsed.lang === 'es') ? parsed.lang : fallback.lang,
      langChosen: parsed.langChosen === true,
      // A view saved before the 3D library existed was never a choice: it was the only way to open.
      view: parsed.viewChosen === true && VIEWS.includes(parsed.view as View) ? (parsed.view as View) : fallback.view,
      viewChosen: parsed.viewChosen === true,
      sort: SORTS.includes(parsed.sort as SortKey) ? (parsed.sort as SortKey) : 'number',
      // Saved before the app had a day: it follows the device.
      light: parsed.light === 'day' || parsed.light === 'night' ? parsed.light : 'auto',
      // Whoever keeps the tournament, left out of its totals on this device.
      hideKeeper: parsed.hideKeeper === true,
    };
  } catch {
    return fallback;
  }
}

interface PrefsStore extends Saved {
  filters: Filters;
  /** The archived games instead of the shelf. Only while editing, and never remembered. */
  archived: boolean;
  setArchived: (archived: boolean) => void;
  setLang: (lang: Lang) => void;
  setView: (view: View) => void;
  setSort: (sort: SortKey) => void;
  setLight: (light: LightChoice) => void;
  setHideKeeper: (hide: boolean) => void;
  setFilters: (patch: Partial<Filters>) => void;
  clearFilters: () => void;
}

export const usePrefs = create<PrefsStore>(set => ({
  ...readPrefs(),
  filters: NO_FILTERS,
  archived: false,
  setArchived: archived => set({ archived }),
  setLang: lang => set({ lang, langChosen: true }),
  setView: view => set({ view, viewChosen: true }),
  setSort: sort => set({ sort }),
  setLight: light => set({ light }),
  setHideKeeper: hideKeeper => set({ hideKeeper }),
  setFilters: patch => set(state => ({ filters: { ...state.filters, ...patch } })),
  // The search stays: it is typed in another place and cleared there.
  clearFilters: () => set(state => ({ filters: { ...NO_FILTERS, query: state.filters.query } })),
}));

usePrefs.subscribe(({ lang, langChosen, view, viewChosen, sort, light, hideKeeper }) => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, langChosen, view, viewChosen, sort, light, hideKeeper } satisfies Saved)); } catch { /* storage unavailable */ }
});
