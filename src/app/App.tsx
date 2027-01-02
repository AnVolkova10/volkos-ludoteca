import { Suspense, lazy, useEffect, useMemo } from 'react';
import { Icon } from '@/components/Icon';
import { SaveNotice } from '@/components/SaveNotice';
import { Constellation } from '@/components/Constellation';
import { LightSwitch } from '@/components/LightSwitch';
import { activeFilters, pickRandom, type SortKey } from '@/domain/filters';
import { pageTitle } from '@/domain/format';
import { signOf } from '@/domain/zodiac';
import { useT } from '@/i18n';
import { ShelfView, TextView } from '@/screens/Collection';
import { FilterPanel } from '@/screens/FilterPanel';
import { GameForm } from '@/screens/GameForm';
import { GameSheet } from '@/screens/GameSheet';
import { KeyPanel } from '@/screens/KeyPanel';
import { usesLocalBackend } from '@/services/api';
import { useEditing } from '@/store/useAccess';
import { useCollection } from '@/store/useCollection';
import { usePrefs } from '@/store/usePrefs';
import styles from './App.module.css';
import { gameIdOf, navigate, useRoute } from './router';
import { useGames } from './useGames';

/** How old the copy on screen may be before coming back to the app reads the collection again. */
const STALE_AFTER_MS = 5 * 60 * 1000;
// three.js comes with this view and only when it is opened: the app itself stays as light as it was.
const Library3D = lazy(() => import('@/screens/Library3D'));

const SORTS: SortKey[] = ['number', 'name', 'score', 'replay', 'minutes', 'complexity'];

export function App() {
  const t = useT();
  const route = useRoute();
  const { total, shown, archivedCount, showingArchived } = useGames();
  const collection = useCollection(state => state.collection);
  const loading = useCollection(state => state.loading);
  const error = useCollection(state => state.error);
  const load = useCollection(state => state.load);
  const { lang, view, sort, filters, setLang, setView, setSort, setFilters, clearFilters, setArchived } = usePrefs();
  const editing = useEditing();
  // The sign of today, when the app was opened.
  const sign = useMemo(() => signOf(new Date()), []);

  // The 3D library is built once and kept: it is built again only when what it draws changed (a game added or
  // archived, a name, a box's size or colour), not on every read of the collection nor on every keystroke.
  const drawn = JSON.stringify((collection?.games ?? []).filter(game => game.active).map(game => [game.id, game.name, game.emoji, game.values.boxLong, game.values.boxDeep, game.values.boxThick, game.values.boxColor, game.values.boxAccent, game.values.format, game.values.heldBy]));
  // The list depends on `drawn` on purpose: it says when the games on the shelf changed in something that is drawn.
  const onShelf = useMemo(() => (collection?.games ?? []).filter(game => game.active), [drawn]);
  const saveLayout = useCollection(state => state.saveLayout);
  const gameId = gameIdOf(route);
  const openGame = gameId === null ? undefined : collection?.games.find(game => game.id === gameId);
  const panelOpen = route.params.panel === 'filters' && gameId === null;
  // Over a ficha: the form, for whoever holds the key, and the key itself for whoever does not.
  const formOpen = route.params.panel === 'edit' && openGame !== undefined && editing;
  const keyOpen = route.params.panel === 'key' || (route.params.panel === 'edit' && !editing);
  const filtersOn = activeFilters(filters);

  // The copy on the device is already on screen; this brings it up to date behind it. An app left open (installed,
  // or a tab from yesterday) reads again when it is looked at after a while.
  useEffect(() => {
    void load();
    const refresh = () => {
      const { updatedAt } = useCollection.getState();
      if (document.visibilityState === 'visible' && Date.now() - Date.parse(updatedAt || '1970-01-01') > STALE_AFTER_MS) void load();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [load]);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    document.title = pageTitle(keyOpen ? t.edit.keyTitle : formOpen && openGame ? t.edit.editGame(openGame.name) : openGame?.name ?? (panelOpen ? t.whatToPlay : undefined));
  }, [openGame, panelOpen, formOpen, keyOpen, t]);

  const pick = () => {
    const game = pickRandom(shown);
    if (game) navigate(`/game/${game.id}`);
  };

  return (
    <div className={styles.app} data-fill={view === 'space'}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <h1>Volkoteca</h1>
          <p aria-live="polite">{!collection ? ' ' : showingArchived ? t.edit.archivedCount(shown.length) : shown.length === total ? t.games(total) : t.ofGames(shown.length, total)}</p>
        </div>
        {/* The constellation of the day the app is opened on. */}
        <Constellation sign={sign} />
      </header>
      {/* Three ways to look at the same collection, and the page's own tools: its language, and day or night. */}
      <div className={styles.tabs}>
        <div className={styles.views} role="group" aria-label={t.viewLabel}>
          <button type="button" aria-pressed={view === 'visual'} onClick={() => setView('visual')} title={t.visualView}>{t.visualTab}</button>
          <button type="button" aria-pressed={view === 'text'} onClick={() => setView('text')} title={t.textView}>{t.textTab}</button>
          <button type="button" aria-pressed={view === 'space'} onClick={() => setView('space')} aria-label={t.spaceView} title={t.spaceView}>{t.spaceTab}</button>
        </div>
        <div className={styles.langs} role="group" aria-label={t.language}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
        </div>
        <LightSwitch />
      </div>

      <main className={styles.main} data-wide={view === 'space'}>
        {collection && view !== 'space' && (
          <div className={styles.sortRow} data-plain={view === 'visual'}>
            {/* What was archived, for whoever edits: the way to bring a game back. */}
            {editing && archivedCount > 0 && (
              <button type="button" className={styles.archived} aria-pressed={showingArchived} onClick={() => setArchived(!showingArchived)}>
                <Icon name="archive" size={16} />{showingArchived ? t.edit.backToShelf : t.edit.archivedCount(archivedCount)}
              </button>
            )}
            {/* The shelf has an order of its own, by size: sorting is the list's. */}
            {view === 'text' && (
              <label className={styles.sort}>
                <span>{t.sortBy}</span>
                <select value={sort} onChange={event => setSort(event.target.value as SortKey)}>
                  {SORTS.map(key => <option key={key} value={key}>{t.sort[key]}</option>)}
                </select>
              </label>
            )}
          </div>
        )}

        {!collection && (
          <div className={styles.state}>
            {error ? (
              <>
                <p className={styles.stateTitle}>{t.loadFailed}</p>
                <p>{usesLocalBackend ? t.loadFailedLocalHint : t.loadFailedHint}</p>
                <button type="button" className={styles.primary} onClick={() => void load()} disabled={loading}>{t.retry}</button>
              </>
            ) : <p className={styles.stateTitle}>{t.loading}</p>}
          </div>
        )}

        {collection && error && <p className={styles.notice}>{t.offlineCopy}</p>}

        {collection && shown.length === 0 && view !== 'space' && (
          <div className={styles.state}>
            <p className={styles.stateTitle}>{t.nothingFound}</p>
            <button type="button" className={styles.primary} onClick={() => { clearFilters(); setFilters({ query: '' }); }}>{t.clearFilters}</button>
          </div>
        )}

        {collection && shown.length > 0 && view !== 'space' && (
          view === 'text' ? <TextView games={shown} /> : <ShelfView games={shown} />
        )}

        {/* The library keeps every box in its place: what the filters leave out fades, it does not go away. */}
        {collection && view === 'space' && (
          <Suspense fallback={<div className={styles.state}><p className={styles.stateTitle}>{t.space.building}</p></div>}>
            <Library3D games={onShelf} shown={shown} layout={collection.layout ?? null} onArrange={saveLayout} />
          </Suspense>
        )}
      </main>

      {/* Within the thumb's reach: search, «¿Qué jugamos?» and the die. */}
      <nav className={styles.dock} aria-label={t.whatToPlay}>
        <label className={styles.search}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">{t.search}</span>
          <input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false} placeholder={t.search} value={filters.query} onChange={event => setFilters({ query: event.target.value })} />
          {filters.query && <button type="button" onClick={() => setFilters({ query: '' })} aria-label={t.clearSearch}><Icon name="close" size={16} /></button>}
        </label>
        <button type="button" className={styles.filters} onClick={() => navigate('/', { panel: 'filters' })} aria-label={filtersOn > 0 ? `${t.filters} (${filtersOn})` : t.filters} title={t.whatToPlay}>
          <Icon name="sliders" size={22} />
          {filtersOn > 0 && <span className={styles.badge}>{filtersOn}</span>}
        </button>
        {/* The tournament is a page of its own: its editions, and each game's plays. */}
        <button type="button" className={styles.filters} onClick={() => navigate('/torneo')} aria-label={t.tournament.open} title={t.tournament.open}><Icon name="trophy" size={22} /></button>
        <button type="button" className={styles.die} onClick={pick} disabled={shown.length === 0} aria-label={t.pickForMe} title={t.pickForMe}><Icon name="die" size={24} /></button>
      </nav>

      {panelOpen && <FilterPanel />}
      {gameId !== null && collection && <GameSheet id={gameId} covered={formOpen || keyOpen} />}
      {formOpen && gameId !== null && <GameForm key={gameId} id={gameId} />}
      {keyOpen && <KeyPanel gameId={gameId} />}
      <SaveNotice />
    </div>
  );
}
