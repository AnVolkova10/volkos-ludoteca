import { create } from 'zustand';
import { DEFAULT_SKY, SKIES, type Sky } from '@/app/sky';
import { NO_FILTERS, type Filters, type SortKey } from '@/domain/filters';
import type { Lang } from '@/types';

// What each device remembers: the language, the view and the order.
const PREFS_KEY = 'volkos-ludoteca:prefs:v1';

/** space: the library in 3D. visual: the shelf, in 2D. text: the list. */
export type View = 'space' | 'visual' | 'text';
const VIEWS: View[] = ['space', 'visual', 'text'];

/** `viewChosen`: someone picked the view on this device. Until then each device opens the one that suits it. */
type Saved = { lang: Lang; view: View; viewChosen: boolean; sort: SortKey; sky: Sky };

/** A computer (a mouse, something to pass over a box with) opens in 3D; a phone, on the shelf. */
export function suitedView(): View {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'space' : 'visual';
}

const SORTS: SortKey[] = ['number', 'name', 'score', 'replay', 'minutes', 'complexity'];

function deviceLang(): Lang {
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

// A link can say how to open: ?view=text&lang=es.
function fromAddress(saved: Saved): Saved {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  const lang = params.get('lang');
  return {
    ...saved,
    view: VIEWS.includes(view as View) ? (view as View) : saved.view,
    lang: lang === 'en' || lang === 'es' ? lang : saved.lang,
  };
}

function readPrefs(): Saved {
  return fromAddress(readSaved());
}

function readSaved(): Saved {
  const fallback: Saved = { lang: deviceLang(), view: suitedView(), viewChosen: false, sort: 'number', sky: DEFAULT_SKY };
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Saved> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      lang: parsed.lang === 'en' || parsed.lang === 'es' ? parsed.lang : fallback.lang,
      // A view saved before the 3D library existed was never a choice: it was the only way to open.
      view: parsed.viewChosen === true && VIEWS.includes(parsed.view as View) ? (parsed.view as View) : fallback.view,
      viewChosen: parsed.viewChosen === true,
      sky: SKIES.includes(parsed.sky as Sky) ? (parsed.sky as Sky) : fallback.sky,
      sort: SORTS.includes(parsed.sort as SortKey) ? (parsed.sort as SortKey) : 'number',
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
  setSky: (sky: Sky) => void;
  setLang: (lang: Lang) => void;
  setView: (view: View) => void;
  setSort: (sort: SortKey) => void;
  setFilters: (patch: Partial<Filters>) => void;
  clearFilters: () => void;
}

export const usePrefs = create<PrefsStore>(set => ({
  ...readPrefs(),
  filters: NO_FILTERS,
  archived: false,
  setArchived: archived => set({ archived }),
  setSky: sky => set({ sky }),
  setLang: lang => set({ lang }),
  setView: view => set({ view, viewChosen: true }),
  setSort: sort => set({ sort }),
  setFilters: patch => set(state => ({ filters: { ...state.filters, ...patch } })),
  // The search stays: it is typed in another place and cleared there.
  clearFilters: () => set(state => ({ filters: { ...NO_FILTERS, query: state.filters.query } })),
}));

usePrefs.subscribe(({ lang, view, viewChosen, sort, sky }) => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, view, viewChosen, sort, sky } satisfies Saved)); } catch { /* storage unavailable */ }
});
