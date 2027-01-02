import type { CSSProperties, MouseEvent } from 'react';
import { navigate } from '@/app/router';
import { Icon } from '@/components/Icon';
import { BOX_HUES, boxHue } from '@/domain/boxes';
import { numberOf, textOf } from '@/domain/filters';
import { minutesLabel, playersRange } from '@/domain/format';
import { colourOf, inkOn, sizeOf, standsAlone } from '@/domain/space';
import { useLang, useT } from '@/i18n';
import type { Game } from '@/types';
import styles from './Collection.module.css';

// The collection, two ways: the shelf, with every box in sight, and the same games as a list of text.
// A touch opens the ficha.

const open = (game: Game) => (event: MouseEvent) => {
  // A plain touch opens the ficha inside the app; with Ctrl or a middle click the link opens as a link.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  navigate(`/game/${game.id}`);
};

/** How many screen pixels a millimetre of a box takes on the shelf. */
const SCALE = 0.45;
/** The tallest a spine is drawn, in px: a row of the shelf is this tall, and a longer box is cut down to it. */
const TALLEST = 134;
/** A spine is never narrower than a finger can find and a name can be read on, in px. */
const NARROWEST = 21;

/**
 * The shelf: every box standing on its spine, side by side, as books in a library. Each one has the colour of its
 * box, is as tall as its box is long and as wide as it is thick, and carries its name as it is written. A game with
 * no box (a few loose objects) is a little one, shorter than all the rest.
 */
export function ShelfView({ games }: { games: Game[] }) {
  const t = useT();
  return (
    <div className={styles.case}>
      {games.map(game => {
        const size = sizeOf(game);
        const away = textOf(game, 'heldBy').trim();
        const own = colourOf(game, 'boxColor');
        const main = own || `var(--c-${BOX_HUES.includes(boxHue(game)) ? boxHue(game) : 'gray'})`;
        const ink = own ? (inkOn(own) === 'light' ? '#fffaf0' : '#1b1d24') : 'var(--ink)';
        const tall = Math.min(TALLEST, Math.max(46, Math.round(size.long * SCALE)));
        const wide = Math.max(NARROWEST, Math.round(size.thick * SCALE));
        // A long name is made smaller before it is cut: it has the spine's height to be read in.
        const fontSize = Math.max(7.5, Math.min(12, (tall - 14) / (game.name.length * 0.6)));
        const style = { width: wide, height: tall, '--h': `${tall}px`, '--box': main, '--box-ink': ink, fontSize } as CSSProperties;
        return (
          <a key={game.id} className={styles.spine} href={`#/game/${game.id}`} onClick={open(game)} style={style} data-away={away !== ''} data-loose={standsAlone(game)}
            aria-label={away ? `${game.name} · ${t.space.heldBy(away)}` : game.name} title={away ? `${game.name} · ${t.space.heldBy(away)}` : game.name}>
            <span>{game.name}</span>
          </a>
        );
      })}
    </div>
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
            <span className={styles.rowWeight} aria-hidden="true"><i style={{ '--d': `${5 + (numberOf(game, 'complexity') ?? 1) * 3.4}px` } as CSSProperties} /></span>
            <span className={styles.rowName}><span aria-hidden="true">{game.emoji} </span>{game.name}{textOf(game, 'heldBy') && <small className={styles.rowAway}> · {t.space.heldBy(textOf(game, 'heldBy'))}</small>}</span>
            <span className={styles.rowFacts}>
              <span><Icon name="meeple" size={13} />{playersRange(game) || '—'}</span>
              <span><Icon name="hourglass" size={13} />{minutesLabel(game, lang) || '—'}</span>
              <span className="visually-hidden">{t.ficha.complexity}: {numberOf(game, 'complexity') ?? '—'}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
