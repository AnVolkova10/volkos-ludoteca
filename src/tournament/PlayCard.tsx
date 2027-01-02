import type { ReactNode } from 'react';
import { formatNumber } from '@/domain/format';
import { byPlace, dayLabel, detailOf, detailTotal, type Play } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import { Dot } from './Dot';
import type { Lookup } from './lookup';
import styles from './Tournament.module.css';

/**
 * One play, from the first place to the last: who, what they scored in the game and, in an edition, the points it
 * gave them. `head`: what goes above it (the game, the day, the edition), chosen by the screen that shows it.
 */
export function PlayCard({ play, lookup, head, action }: { play: Play; lookup: Lookup; head?: ReactNode; action?: ReactNode }) {
  const t = useT().tournament;
  const lang = useLang();
  const event = play.eventId ? lookup.event(play.eventId) : null;
  return (
    <div className={styles.play}>
      {(head || action) && <div className={styles.playHead}><div className={styles.playTitle}>{head}</div>{action}</div>}
      <ol className={styles.results}>
        {byPlace(play).map(result => (
          <li key={result.person} data-first={result.place === 1}>
            <span className={styles.placeNumber}>{t.place(result.place)}</span>
            <Dot color={lookup.colorOf(result.person, event)} />
            <span className={styles.who}>{lookup.nameOf(result.person)}</span>
            {result.score !== null && <span className={styles.score}>{formatNumber(result.score, lang)}</span>}
            {result.points !== null && <span className={styles.pts}>{t.points(formatNumber(result.points, lang))}</span>}
          </li>
        ))}
      </ol>
      {play.note && <p className={styles.note}>{play.note}</p>}
      <PlayDetail play={play} lookup={lookup} />
    </div>
  );
}

/**
 * What happened inside a play, folded until someone wants it: a line per round, or per thing the game counts, and a
 * column per player, in the order they finished. Nothing when the play was noted without it.
 */
function PlayDetail({ play, lookup }: { play: Play; lookup: Lookup }) {
  const t = useT().tournament;
  const lang = useLang();
  const lines = detailOf(play.sheet);
  if (lines.length === 0) return null;
  const event = play.eventId ? lookup.event(play.eventId) : null;
  const people = byPlace(play).map(result => result.person);
  const shown = (value: number | null | undefined) => (value === null || value === undefined ? <span className={styles.none}>·</span> : formatNumber(value, lang));
  return (
    <details className={styles.detail}>
      <summary>{t.detail}</summary>
      <div className={styles.tableWrap}>
        <table className={styles.detailTable}>
          <thead>
            <tr>
              <td />
              {people.map(person => <th key={person} scope="col"><Dot color={lookup.colorOf(person, event)} size={9} /><span>{lookup.nameOf(person)}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={index}>
                <th scope="row">{line.label || t.lineName(index + 1)}</th>
                {people.map(person => <td key={person}>{shown(line.values[person])}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t.total}</th>
              {people.map(person => <td key={person}>{shown(detailTotal(lines, person))}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
    </details>
  );
}

/** What a play's head says when it is shown away from its edition: the day and where it belongs. */
export function PlayWhen({ play, lookup }: { play: Play; lookup: Lookup }) {
  const t = useT().tournament;
  const lang = useLang();
  const event = play.eventId ? lookup.event(play.eventId) : null;
  return <span className={styles.when}>{dayLabel(play.date, lang)} · {event ? event.name : t.loose}</span>;
}
