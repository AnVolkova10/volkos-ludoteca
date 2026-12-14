import type { CSSProperties } from 'react';
import { DRAWN_BOXES, boxHue, boxKind } from '@/domain/boxes';
import { nameFit } from '@/domain/format';
import type { Game } from '@/types';
import styles from './BoxArt.module.css';

/** About how many letters of the title fit in one line of each kind of box. */
const LETTERS_PER_LINE = { tuck: 8, standard: 9.5, big: 11.5 } as const;

/**
 * A game's box, seen from the front. Its width comes from `--box-w` on any parent; everything inside scales with it.
 * A game without art of its own shows its emoji on a plain box. The name is printed exactly as it is written.
 * `titled={false}` leaves the name out of a plain box that is too small to read, when the name is written beside it.
 */
export function BoxArt({ game, titled = true }: { game: Game; titled?: boolean }) {
  const kind = boxKind(game);
  const drawn = DRAWN_BOXES[game.id];
  const hue = boxHue(game);
  // A long single word shrinks a little to fit its box before it has to break in two.
  const style = { '--hue': `var(--c-${hue})`, '--hue-ink': `var(--k-${hue})`, '--fit': nameFit(game.name, LETTERS_PER_LINE[kind]) } as CSSProperties;

  return (
    <span className={styles.box} data-kind={kind} data-titled={titled} style={style}>
      <span className={`${styles.face} ${drawn ? styles[drawn] : styles.plain}`}>
        {drawn ? <Drawn which={drawn} game={game} /> : (
          <>
            <span className={styles.lid} />
            <span className={styles.token}><span className={styles.emoji}>{game.emoji}</span></span>
            <span className={styles.title}>{game.name}</span>
          </>
        )}
      </span>
    </span>
  );
}

function Drawn({ which, game }: { which: NonNullable<(typeof DRAWN_BOXES)[number]>; game: Game }) {
  switch (which) {
    case 'flip7':
      return (
        <>
          <span className={styles.artTitle}>FLIP</span>
          <span className={styles.seven}>7</span>
        </>
      );
    case 'towers':
      return (
        <>
          <span className={styles.bars}>{[38, 62, 50, 78, 56].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</span>
          <span className={styles.artTitle}>{game.name}</span>
        </>
      );
    case 'torito':
      return (
        <>
          <span className={styles.sun}><span className={styles.artEmoji}>{game.emoji}</span></span>
          <span className={styles.artTitle}>{game.name}</span>
        </>
      );
    default:
      return (
        <>
          <span className={styles.artEmoji}>{game.emoji}</span>
          <span className={styles.artTitle}>{game.name}</span>
        </>
      );
  }
}
