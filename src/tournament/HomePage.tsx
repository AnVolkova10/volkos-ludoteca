import { navigate } from '@/app/router';
import { Icon } from '@/components/Icon';
import { formatNumber } from '@/domain/format';
import { dayLabel, eventsByMonth, leadersOf, newestFirst, monthLabel, standings, type GameEvent } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import shell from '@/screens/Bleff.module.css';
import type { Lookup } from './lookup';
import { EVENT_FORM, PEOPLE, PLAY_FORM, STATS, eventPath } from './paths';
import { PlayCard, PlayWhen } from './PlayCard';
import styles from './Tournament.module.css';

/** The tournament's first screen: its editions, the people, and the last plays loaded. */
export function HomePage({ lookup, editing }: { lookup: Lookup; editing: boolean }) {
  const t = useT().tournament;
  const lang = useLang();
  const { tournament } = lookup;
  // Under the month each one was held in: two editions of January are seen as January's.
  const months = eventsByMonth(tournament.events);
  const events = months.flatMap(month => month.events);
  const latest = newestFirst(tournament.plays).slice(0, 5);
  const people = tournament.people.filter(person => person.active).length;

  const leading = (event: GameEvent) => {
    const leaders = leadersOf(event, tournament.plays);
    if (leaders.length === 0) return '';
    const points = t.points(formatNumber(standings(event, tournament.plays)[0].total, lang));
    const names = leaders.map(lookup.nameOf).join(', ');
    return event.closed ? t.wonBy(names, points) : t.leads(names, points);
  };

  return (
    <>
      <header className={styles.hero}><h1>{t.title}</h1></header>

      <div className={styles.columns} data-even={latest.length > 0}>
        <div>
      <section className={shell.card}>
        <h2 className={shell.label}>{t.editions}</h2>
        {events.length === 0 && <p className={styles.empty}>{t.noEditions}{editing ? ` ${t.noEditionsHint}` : ''}</p>}
        {months.map(({ month, events: held }) => (
          <div key={month} className={styles.month}>
            <h3>{monthLabel(held[0].date, lang)}</h3>
            <ul className={styles.list}>
              {held.map(event => (
                <li key={event.id}>
                  <button type="button" className={styles.row} onClick={() => navigate(eventPath(event.id))}>
                    <span className={styles.rowText}>
                      <strong>{event.name}</strong>
                      <span>{event.name !== event.id && `${event.id} · `}{dayLabel(event.date, lang)} · {t.playersCount(event.seats.length)} · <span data-closed={event.closed} className={styles.status}>{event.closed ? t.isClosed : t.isOpen}</span></span>
                      {leading(event) && <span className={styles.leading}>{leading(event)}</span>}
                    </span>
                    <Icon name="next" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {editing && <button type="button" className={events.length === 0 && people > 0 ? shell.primary : shell.secondary} onClick={() => navigate(EVENT_FORM)}>{t.newEdition}</button>}
      </section>

      <section className={shell.card}>
        <button type="button" className={styles.row} onClick={() => navigate(PEOPLE)}>
          <span className={styles.rowText}><strong>{t.people}</strong><span>{people === 0 ? t.noPeople : t.playersCount(people)}</span></span>
          <Icon name="next" size={18} />
        </button>
        {tournament.plays.some(play => play.active && play.eventId !== '') && (
          <button type="button" className={styles.row} onClick={() => navigate(STATS)}>
            <span className={styles.rowText}><strong>{t.stats.title}</strong><span>{t.stats.link}</span></span>
            <Icon name="next" size={18} />
          </button>
        )}
      </section>

        </div>
        <div>
      {latest.length > 0 && (
        <section className={shell.card}>
          <h2 className={shell.label}>{t.latest}</h2>
          {latest.map(play => (
            <PlayCard key={play.id} play={play} lookup={lookup} head={<><strong><span aria-hidden="true">{lookup.game(play.gameId)?.emoji} </span>{lookup.gameName(play.gameId)}</strong><PlayWhen play={play} lookup={lookup} /></>} />
          ))}
        </section>
      )}

        </div>
      </div>

      {editing && <button type="button" className={shell.secondary} onClick={() => navigate(PLAY_FORM)}>{t.loosePlay}</button>}
    </>
  );
}
