import { useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { activeFilters, pickRandom, type SortKey } from '@/domain/filters';
import { pageTitle } from '@/domain/format';
import { useT } from '@/i18n';
import { DeckView, ShelfView, TextView } from '@/screens/Collection';
import { FilterPanel } from '@/screens/FilterPanel';
import { GameSheet } from '@/screens/GameSheet';
import { useCollection } from '@/store/useCollection';
import { usePrefs } from '@/store/usePrefs';
import styles from './App.module.css';
import { gameIdOf, navigate, useRoute } from './router';
import { useGames } from './useGames';

const SORTS: SortKey[] = ['number', 'name', 'score', 'replay', 'minutes', 'complexity'];

export function App() {
  const t = useT();
  const route = useRoute();
  const { total, shown } = useGames();
  const collection = useCollection(state => state.collection);
  const loading = useCollection(state => state.loading);
  const error = useCollection(state => state.error);
  const load = useCollection(state => state.load);
  const { lang, direction, view, sort, filters, setLang, setDirection, setView, setSort, setFilters, clearFilters } = usePrefs();

  const gameId = gameIdOf(route);
  const openGame = gameId === null ? undefined : collection?.games.find(game => game.id === gameId);
  const panelOpen = route.params.panel === 'filters' && gameId === null;
  const filtersOn = activeFilters(filters);

  // The copy on the device is already on screen; this brings it up to date behind it.
  useEffect(() => { void load(); }, [load]);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    document.title = pageTitle(openGame?.name ?? (panelOpen ? t.whatToPlay : undefined));
  }, [openGame, panelOpen, t]);

  const pick = () => {
    const game = pickRandom(shown);
    if (game) navigate(`/game/${game.id}`);
  };

  return (
    <div className={styles.app} data-direction={direction}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <h1>Volko’s Ludoteca</h1>
          <p aria-live="polite">{collection ? (shown.length === total ? t.games(total) : t.ofGames(shown.length, total)) : ' '}</p>
        </div>
        <div className={styles.tools}>
          <div className={styles.switch} role="group" aria-label={t.viewLabel}>
            <button type="button" aria-pressed={view === 'visual'} onClick={() => setView('visual')} aria-label={t.visualView} title={t.visualView}><Icon name="boxes" size={20} /></button>
            <button type="button" aria-pressed={view === 'text'} onClick={() => setView('text')} aria-label={t.textView} title={t.textView}><Icon name="list" size={20} /></button>
          </div>
          <div className={styles.switch} role="group" aria-label={t.language}>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
            <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
          </div>
        </div>
      </header>

      {/* Sprint 0 only: the two directions to compare. It goes away when Ángela chooses one. */}
      <div className={styles.test} role="group" aria-label={t.prototype.label}>
        <span>{t.prototype.label}</span>
        <button type="button" aria-pressed={direction === 'shelf'} onClick={() => setDirection('shelf')}>{t.prototype.shelf}</button>
        <button type="button" aria-pressed={direction === 'deck'} onClick={() => setDirection('deck')}>{t.prototype.deck}</button>
      </div>

      <main className={styles.main}>
        {collection && (
          <label className={styles.sort}>
            <span>{t.sortBy}</span>
            <select value={sort} onChange={event => setSort(event.target.value as SortKey)}>
              {SORTS.map(key => <option key={key} value={key}>{t.sort[key]}</option>)}
            </select>
          </label>
        )}

        {!collection && (
          <div className={styles.state}>
            {error ? (
              <>
                <p className={styles.stateTitle}>{t.loadFailed}</p>
                <p>{t.loadFailedHint}</p>
                <button type="button" className={styles.primary} onClick={() => void load()} disabled={loading}>{t.retry}</button>
              </>
            ) : <p className={styles.stateTitle}>{t.loading}</p>}
          </div>
        )}

        {collection && error && <p className={styles.notice}>{t.offlineCopy}</p>}

        {collection && shown.length === 0 && (
          <div className={styles.state}>
            <p className={styles.stateTitle}>{t.nothingFound}</p>
            <button type="button" className={styles.primary} onClick={() => { clearFilters(); setFilters({ query: '' }); }}>{t.clearFilters}</button>
          </div>
        )}

        {collection && shown.length > 0 && (
          view === 'text' ? <TextView games={shown} /> : direction === 'shelf' ? <ShelfView games={shown} /> : <DeckView games={shown} />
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
        <button type="button" className={styles.die} onClick={pick} disabled={shown.length === 0} aria-label={t.pickForMe} title={t.pickForMe}><Icon name="die" size={24} /></button>
      </nav>

      {panelOpen && <FilterPanel />}
      {gameId !== null && collection && <GameSheet id={gameId} />}
    </div>
  );
}
