import { create } from 'zustand';
import { NO_FILTERS, type Filters, type SortKey } from '@/domain/filters';
import type { Lang } from '@/types';

// What each device remembers: the language, the view and, while the design is being chosen, which test is on screen.
const PREFS_KEY = 'volkos-ludoteca:prefs:v1';

/** The design tests of Sprint 0 (docs/DESIGN_DIRECTION.md). Only one stays once Ángela chooses. */
export type Direction = 'shelf' | 'deck';
export type View = 'visual' | 'text';

type Saved = { lang: Lang; direction: Direction; view: View; sort: SortKey };

const SORTS: SortKey[] = ['number', 'name', 'score', 'replay', 'minutes', 'complexity'];

function deviceLang(): Lang {
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

// A link can say which test to open: ?test=deck&view=text&lang=es. Handy to send one direction to the phone.
function fromAddress(saved: Saved): Saved {
  const params = new URLSearchParams(window.location.search);
  const test = params.get('test');
  const view = params.get('view');
  const lang = params.get('lang');
  return {
    ...saved,
    direction: test === 'deck' || test === 'shelf' ? test : saved.direction,
    view: view === 'text' || view === 'visual' ? view : saved.view,
    lang: lang === 'en' || lang === 'es' ? lang : saved.lang,
  };
}

function readPrefs(): Saved {
  return fromAddress(readSaved());
}

function readSaved(): Saved {
  const fallback: Saved = { lang: deviceLang(), direction: 'shelf', view: 'visual', sort: 'number' };
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<Saved> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      lang: parsed.lang === 'en' || parsed.lang === 'es' ? parsed.lang : fallback.lang,
      direction: parsed.direction === 'deck' ? 'deck' : 'shelf',
      view: parsed.view === 'text' ? 'text' : 'visual',
      sort: SORTS.includes(parsed.sort as SortKey) ? (parsed.sort as SortKey) : 'number',
    };
  } catch {
    return fallback;
  }
}

interface PrefsStore extends Saved {
  filters: Filters;
  setLang: (lang: Lang) => void;
  setDirection: (direction: Direction) => void;
  setView: (view: View) => void;
  setSort: (sort: SortKey) => void;
  setFilters: (patch: Partial<Filters>) => void;
  clearFilters: () => void;
}

export const usePrefs = create<PrefsStore>(set => ({
  ...readPrefs(),
  filters: NO_FILTERS,
  setLang: lang => set({ lang }),
  setDirection: direction => set({ direction }),
  setView: view => set({ view }),
  setSort: sort => set({ sort }),
  setFilters: patch => set(state => ({ filters: { ...state.filters, ...patch } })),
  // The search stays: it is typed in another place and cleared there.
  clearFilters: () => set(state => ({ filters: { ...NO_FILTERS, query: state.filters.query } })),
}));

usePrefs.subscribe(({ lang, direction, view, sort }) => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ lang, direction, view, sort } satisfies Saved)); } catch { /* storage unavailable */ }
});
