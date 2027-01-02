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
/** How long a name is, in ems of the app's letters at their firm weight: capitals are wider than small letters. */
const emsOf = (name: string): number => [...name].reduce((sum, letter) => sum + (letter === ' ' ? 0.28 : /[A-ZÁÉÍÓÚÑÜ0-9&¿?]/.test(letter) ? 0.72 : /[iljtfr.,:;!¡'’]/.test(letter) ? 0.36 : 0.58), 0);
/** The smallest letters a name is written in, in px. Only a name too long for the tallest spine at this size is cut. */
const SMALLEST = 6;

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
        // As tall as the box is long; and never so short that its name does not fit: a name is made smaller before
        // it is cut, and a short spine grows for a long name.
        const ems = emsOf(game.name);
        const tall = Math.min(TALLEST, Math.max(46, Math.round(size.long * SCALE), Math.ceil(ems * 8.5) + 16));
        // A name too long for one line at the smallest size goes in two, on a spine wide enough for both.
        const inTwo = ems * SMALLEST + 16 > tall;
        const wide = Math.max(inTwo ? 26 : NARROWEST, Math.round(size.thick * SCALE));
        const fontSize = Math.max(SMALLEST, Math.min(inTwo ? 10 : 12, (tall - 16) / (inTwo ? ems * 0.58 : ems)));
        const style = { width: wide, height: tall, '--h': `${tall}px`, '--box': main, '--box-ink': ink, fontSize } as CSSProperties;
        return (
          <a key={game.id} className={styles.spine} href={`#/game/${game.id}`} onClick={open(game)} style={style} data-away={away !== ''} data-loose={standsAlone(game)} data-two={inTwo}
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
