import { create } from 'zustand';
import { NO_FILTERS, type Filters, type SortKey } from '@/domain/filters';
import type { Lang } from '@/types';

// What each device remembers: the language, the view and the order.
const PREFS_KEY = 'volkos-ludoteca:prefs:v1';

export type View = 'visual' | 'text';

type Saved = { lang: Lang; view: View; sort: SortKey };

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
    view: view === 'text' || view === 'visual' ? view : saved.view,
    lang: lang === 'en' || lang === 'es' ? lang : saved.lang,
  };
}

function readPrefs(): Saved {
  return fromAddress(readSaved());
}

function readSaved(): Saved {
  const fallback: Saved = { lang: deviceLang(), view: 'visual', sort: 'number' };
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Saved> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      lang: parsed.lang === 'en' || parsed.lang === 'es' ? parsed.lang : fallback.lang,
      view: parsed.view === 'text' ? 'text' : 'visual',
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
  setLang: lang => set({ lang }),
  setView: view => set({ view }),
  setSort: sort => set({ sort }),
  setFilters: patch => set(state => ({ filters: { ...state.filters, ...patch } })),
  // The search stays: it is typed in another place and cleared there.
  clearFilters: () => set(state => ({ filters: { ...NO_FILTERS, query: state.filters.query } })),
}));

usePrefs.subscribe(({ lang, view, sort }) => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, view, sort } satisfies Saved)); } catch { /* storage unavailable */ }
});
