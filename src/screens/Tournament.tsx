import { useEffect, type ReactNode } from 'react';
import { goBack, navigate, useRoute } from '@/app/router';
import { Icon } from '@/components/Icon';
import { LightSwitch } from '@/components/LightSwitch';
import { pageTitle } from '@/domain/format';
import { useT } from '@/i18n';
import { useEditing } from '@/store/useAccess';
import { useCollection } from '@/store/useCollection';
import { usePrefs } from '@/store/usePrefs';
import { useTournament } from '@/store/useTournament';
import { EventForm } from '@/tournament/EventForm';
import { EventPage } from '@/tournament/EventPage';
import { FromScorer } from '@/tournament/FromScorer';
import { HomePage } from '@/tournament/HomePage';
import { useLookup } from '@/tournament/lookup';
import { EVENT_FORM, PEOPLE, PLAY_FORM, STATS, TOURNAMENT } from '@/tournament/paths';
import { StatsPage } from '@/tournament/StatsPage';
import { PeoplePage } from '@/tournament/PeoplePage';
import { PlayForm } from '@/tournament/PlayForm';
import styles from '@/tournament/Tournament.module.css';
import shell from './Bleff.module.css';
import { KeyPanel } from './KeyPanel';

// The tournament (#/torneo): its editions, each with its table, the people, and the forms to load a play or an
// edition. Anyone with the link reads it; loading and correcting ask for the key, like editing a game. It is a page
// of its own, under the app's night sky: the collection is read behind it only for the games' names.

/** How often an open page asks whether its copy of the tournament is old. Only a copy older than a minute is read again. */
const LOOK_AGAIN_MS = 30_000;

export default function Tournament() {
  const all = useT();
  const t = all.tournament;
  const route = useRoute();
  const { lang, setLang } = usePrefs();
  const editing = useEditing();
  const lookup = useLookup();
  const tournament = useTournament(state => state.tournament);
  const loading = useTournament(state => state.loading);
  const error = useTournament(state => state.error);
  const load = useTournament(state => state.load);
  const dismiss = useTournament(state => state.dismiss);
  const loadCollection = useCollection(state => state.load);

  // The copy on the device is already on screen; this brings it up to date behind it, and again when the page is
  // looked at after a while: someone else may have loaded a play.
  useEffect(() => {
    void load();
    void loadCollection();
    const refresh = () => { if (document.visibilityState === 'visible') useTournament.getState().refresh(); };
    document.addEventListener('visibilitychange', refresh);
    // A phone left on the table looking at an edition sees a play someone else loaded within a minute or so.
    const timer = window.setInterval(refresh, LOOK_AGAIN_MS);
    return () => { document.removeEventListener('visibilitychange', refresh); window.clearInterval(timer); };
  }, [load, loadCollection]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // What a save said belongs to the screen it was made on; and moving to another screen is a moment to look again.
  useEffect(() => { dismiss(); useTournament.getState().refresh(); }, [route.path, dismiss]);

  const home = route.path === TOURNAMENT || route.path === `${TOURNAMENT}/`;
  const keyOpen = route.params.panel === 'key';
  const askKey = () => navigate(route.path, { ...route.params, panel: 'key' });
  const ready = tournament?.ready === true;
  const canEdit = editing && ready;

  // The screen, and what the tab says.
  let title = t.title;
  let view: ReactNode;
  const needsKey = <p className={styles.empty}>{t.enterKey}</p>;
  const eventId = /^\/torneo\/(T[1-9]\d*)$/.exec(route.path)?.[1];
  if (!tournament) {
    view = error
      ? <div className={styles.state}><p>{error.code === 'unsupported_action' ? t.notReady : t.loadFailed}</p><button type="button" className={shell.secondary} onClick={() => void load()} disabled={loading}>{t.retry}</button></div>
      : <div className={styles.state}><p>{t.loading}</p></div>;
  } else if (home) {
    view = <HomePage lookup={lookup} editing={canEdit} />;
  } else if (route.path === PEOPLE) {
    title = t.people;
    view = <PeoplePage lookup={lookup} editing={canEdit} />;
  } else if (route.path === STATS) {
    title = t.stats.title;
    view = <StatsPage lookup={lookup} editing={canEdit} />;
  } else if (route.path === EVENT_FORM) {
    const existing = route.params.id ? lookup.event(route.params.id) : undefined;
    title = existing ? t.editEditionTitle : t.newEditionTitle;
    view = !canEdit ? needsKey : route.params.id && !existing ? <p className={styles.empty}>{t.notFound}</p> : <EventForm key={existing?.id ?? 'new'} lookup={lookup} existing={existing} />;
  } else if (route.path === PLAY_FORM) {
    const existing = route.params.play ? tournament.plays.find(play => play.id === route.params.play && play.active) : undefined;
    title = existing ? t.editPlay : t.newPlay;
    // From a scorekeeper: the game it handed over, matched to the people of the edition and then the same form.
    view = !canEdit ? needsKey : route.params.from === 'anotador' ? <FromScorer lookup={lookup} />
      : route.params.play && !existing ? <p className={styles.empty}>{t.notFound}</p>
      : <PlayForm key={existing?.id ?? `new:${route.params.event ?? ''}:${route.params.game ?? ''}`} lookup={lookup} existing={existing} presetEvent={route.params.event && lookup.event(route.params.event) ? route.params.event : undefined} presetGame={/^\d+$/.test(route.params.game ?? '') ? Number(route.params.game) : undefined} />;
  } else {
    const event = eventId ? tournament.events.find(one => one.id === eventId && one.active) : undefined;
    title = event?.name ?? t.title;
    view = event ? <EventPage lookup={lookup} event={event} editing={canEdit} /> : <p className={styles.empty}>{t.notFound}</p>;
  }
  useEffect(() => { document.title = pageTitle(title); }, [title]);

  return (
    // The pages that are read (the editions, one edition, the statistics) use the width a computer has; a form stays narrow.
    <div className={`${shell.page} ${styles.frame}`} data-wide={Boolean(tournament) && (home || eventId !== undefined || route.path === STATS)}>
      <nav className={shell.nav}>
        {home
          ? <a className={shell.back} href="#/"><Icon name="back" size={18} />{t.home}</a>
          : <button type="button" className={shell.back} onClick={() => goBack(eventId || route.path === PEOPLE || route.path === STATS || route.path === EVENT_FORM ? TOURNAMENT : route.params.event ? `${TOURNAMENT}/${route.params.event}` : TOURNAMENT)}><Icon name="back" size={18} />{t.back}</button>}
        <div className={styles.tools}>
          <div className={shell.switch} role="group" aria-label={all.language}>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
            <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
          </div>
          <LightSwitch />
        </div>
      </nav>
      <main className={shell.main}>
        {tournament && error && <p className={styles.notice}>{t.offline}</p>}
        {tournament && !ready && <p className={styles.notice}>{t.notReady}</p>}
        {view}
        {tournament && ready && !editing && <button type="button" className={styles.quiet} onClick={askKey}><Icon name="pencil" size={16} />{t.enterKey}</button>}
      </main>
      {keyOpen && <KeyPanel gameId={null} />}
    </div>
  );
}
