import type { ReactNode } from 'react';
import { formatNumber } from '@/domain/format';
import { byPlace, dayLabel, type Play } from '@/domain/tournament';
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
    </div>
  );
}

/** What a play's head says when it is shown away from its edition: the day and where it belongs. */
export function PlayWhen({ play, lookup }: { play: Play; lookup: Lookup }) {
  const t = useT().tournament;
  const lang = useLang();
  const event = play.eventId ? lookup.event(play.eventId) : null;
  return <span className={styles.when}>{dayLabel(play.date, lang)} · {event ? event.name : t.loose}</span>;
}
