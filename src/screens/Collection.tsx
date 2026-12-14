import type { CSSProperties, MouseEvent } from 'react';
import { navigate } from '@/app/router';
import { BoxArt } from '@/components/BoxArt';
import { Icon } from '@/components/Icon';
import { Steps } from '@/components/Steps';
import { numberOf } from '@/domain/filters';
import { minutesLabel, nameFit, playersRange } from '@/domain/format';
import { useLang, useT } from '@/i18n';
import type { Game } from '@/types';
import styles from './Collection.module.css';

// The collection, three ways. «Shelf» and «Deck» are the two design tests; «Text» exists whichever one stays.
// All three show the same games in the same order, and a touch opens the ficha.

const open = (game: Game) => (event: MouseEvent) => {
  // A plain touch opens the ficha inside the app; with Ctrl or a middle click the link opens as a link.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  navigate(`/game/${game.id}`);
};

/** A · The shelf: every box standing on its plank, all in sight. */
export function ShelfView({ games }: { games: Game[] }) {
  return (
    <ul className={styles.shelf}>
      {games.map(game => (
        <li key={game.id}>
          <a className={styles.slot} href={`#/game/${game.id}`} onClick={open(game)} aria-label={game.name}>
            <BoxArt game={game} />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** B · The deck: one card per game, with what the back of a box tells: players and time. */
export function DeckView({ games }: { games: Game[] }) {
  const lang = useLang();
  const t = useT();
  return (
    <ul className={styles.deck}>
      {games.map(game => (
        <li key={game.id}>
          <a className={styles.card} href={`#/game/${game.id}`} onClick={open(game)}>
            <span className={styles.cardIndex}>{game.id}</span>
            <span className={styles.cardArt}><BoxArt game={game} titled={false} /></span>
            <span className={styles.cardName} style={{ '--fit': nameFit(game.name, 11.5) } as CSSProperties}>{game.name}</span>
            <span className={styles.cardFacts}>
              <span title={t.ficha.players}><Icon name="meeple" size={13} />{playersRange(game) || '—'}</span>
              <span title={t.ficha.minutes}><Icon name="hourglass" size={13} />{minutesLabel(game, lang) || '—'}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The list: the same collection as text, one line per game. */
export function TextView({ games }: { games: Game[] }) {
  const lang = useLang();
  const t = useT();
  return (
    <ul className={styles.list}>
      {games.map(game => (
        <li key={game.id}>
          <a className={styles.row} href={`#/game/${game.id}`} onClick={open(game)}>
            <span className={styles.rowNumber}>{game.id}</span>
            <span className={styles.rowEmoji} aria-hidden="true">{game.emoji}</span>
            <span className={styles.rowName}>{game.name}</span>
            <span className={styles.rowFacts}>
              <span><Icon name="meeple" size={13} />{playersRange(game) || '—'}</span>
              <span><Icon name="hourglass" size={13} />{minutesLabel(game, lang) || '—'}</span>
              <Steps value={numberOf(game, 'complexity')} label={t.ficha.complexity} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
