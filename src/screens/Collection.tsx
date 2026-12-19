import type { MouseEvent } from 'react';
import { navigate } from '@/app/router';
import { BoxArt } from '@/components/BoxArt';
import { Icon } from '@/components/Icon';
import { Steps } from '@/components/Steps';
import { numberOf, textOf } from '@/domain/filters';
import { minutesLabel, playersRange } from '@/domain/format';
import { useLang, useT } from '@/i18n';
import type { Game } from '@/types';
import styles from './Collection.module.css';

// The collection, two ways: the shelf, with every box in sight, and the same games as a list of text.
// Both show the same games in the same order, and a touch opens the ficha.

const open = (game: Game) => (event: MouseEvent) => {
  // A plain touch opens the ficha inside the app; with Ctrl or a middle click the link opens as a link.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  navigate(`/game/${game.id}`);
};

/** The shelf: every box standing on its plank, all in sight. */
export function ShelfView({ games }: { games: Game[] }) {
  const t = useT();
  return (
    <ul className={styles.shelf}>
      {games.map(game => (
        <li key={game.id}>
          <a className={styles.slot} href={`#/game/${game.id}`} onClick={open(game)} aria-label={textOf(game, 'heldBy') ? `${game.name} · ${t.space.heldBy(textOf(game, 'heldBy'))}` : game.name} data-away={textOf(game, 'heldBy') !== ''} title={textOf(game, 'heldBy') ? t.space.heldBy(textOf(game, 'heldBy')) : undefined}>
            <BoxArt game={game} />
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
            <span className={styles.rowName}>{game.name}{textOf(game, 'heldBy') && <small className={styles.rowAway}> · {t.space.heldBy(textOf(game, 'heldBy'))}</small>}</span>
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
