import { navigate } from '@/app/router';
import { dayLong, disciplineOf, gamesOfEvent, playsOfEvent, type GameEvent } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import shell from '@/screens/Bleff.module.css';
import { useTournament } from '@/store/useTournament';
import { useProblemText, type Lookup } from './lookup';
import { EventStory } from './EventStory';
import { EVENT_FORM, PLAY_FORM } from './paths';
import { PlayCard } from './PlayCard';
import { Standings } from './Standings';
import styles from './Tournament.module.css';

/** One edition: its table, and each of its games with how it went. With the key, the way to load and correct. */
export function EventPage({ event, lookup, editing }: { event: GameEvent; lookup: Lookup; editing: boolean }) {
  const t = useT().tournament;
  const lang = useLang();
  const saving = useTournament(state => state.saving);
  const saveEvent = useTournament(state => state.saveEvent);
  const problem = useProblemText();
  const plays = playsOfEvent(lookup.tournament.plays, event.id);
  const games = gamesOfEvent(event, plays);
  const correct = (playId: string) => <button type="button" className={styles.small} onClick={() => navigate(PLAY_FORM, { play: playId })}>{t.correct}</button>;
  const load = (gameId?: number) => navigate(PLAY_FORM, { event: event.id, game: gameId === undefined ? undefined : String(gameId) });

  return (
    <>
      <header className={styles.head}>
        <h1>{event.name}</h1>
        <p>{event.name !== event.id && `${event.id} · `}{dayLong(event.date, lang)} · <span className={styles.status} data-closed={event.closed}>{event.closed ? t.isClosed : t.isOpen}</span></p>
      </header>

      <div className={styles.columns} data-even="false">
        <div>
      <section className={shell.card}>
        <h2 className={shell.label}>{t.table}</h2>
        <Standings event={event} lookup={lookup} />
        {plays.length === 0 && <p className={styles.empty}>{t.tableEmpty}</p>}
        <EventStory event={event} lookup={lookup} />
      </section>
        </div>
        <div>
      <section className={shell.card}>
        <h2 className={shell.label}>{t.games}</h2>
        {games.length === 0 && <p className={styles.empty}>{t.noGames}</p>}
        {games.map(gameId => {
          const discipline = disciplineOf(event.games.find(slot => slot.gameId === gameId)?.discipline ?? '');
          const ofGame = plays.filter(play => play.gameId === gameId);
          return (
            <div key={gameId} className={styles.slot}>
              <div className={styles.slotHead}>
                <span className={styles.sign} aria-hidden="true">{lookup.game(gameId)?.emoji || '🎲'}</span>
                <div className={styles.slotText}>
                  <h3>{lookup.gameName(gameId)}</h3>
                  {discipline && <p><span aria-hidden="true">{discipline.sign} </span>{t.disciplines[discipline.key]}</p>}
                </div>
                {/* One play, as almost always: its way to be corrected sits beside the game's name. */}
                {editing && ofGame.length === 1 && correct(ofGame[0].id)}
              </div>
              {ofGame.length === 0 && !editing && <p className={styles.empty}>{t.notPlayed}</p>}
              {ofGame.map((play, index) => (
                <PlayCard key={play.id} play={play} lookup={lookup} head={ofGame.length > 1 ? <span className={styles.when}>{t.playNumber(index + 1)}</span> : undefined} action={editing && ofGame.length > 1 ? correct(play.id) : undefined} />
              ))}
              {editing && ofGame.length === 0 && <button type="button" className={shell.secondary} onClick={() => load(gameId)}>{t.loadPlay}</button>}
            </div>
          );
        })}
        {editing && <button type="button" className={styles.quiet} onClick={() => load()}>{t.otherGame}</button>}
      </section>
        </div>
      </div>

      {editing && (
        <div className={styles.actions}>
          {problem && <p className={shell.problem} role="alert">{problem}</p>}
          <button type="button" className={shell.secondary} onClick={() => navigate(EVENT_FORM, { id: event.id })}>{t.editEdition}</button>
          <button type="button" className={shell.secondary} disabled={saving} onClick={() => void saveEvent({ ...event, closed: !event.closed })}>{saving ? t.saving : event.closed ? t.reopenEdition : t.closeEdition}</button>
        </div>
      )}
    </>
  );
}
