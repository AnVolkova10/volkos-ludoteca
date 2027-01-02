import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { navigate } from '@/app/router';
import { Icon } from '@/components/Icon';
import { Steps } from '@/components/Steps';
import { BOX_HUES, boxHue } from '@/domain/boxes';
import { numberOf, textOf } from '@/domain/filters';
import { minutesLabel, playersRange } from '@/domain/format';
import { colourOf, inkOn, shelve, sizeOf, standsAlone } from '@/domain/space';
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

/** A box on the flat shelf is never thinner than a finger can find, in mm: a loose card is drawn as thick as this. */
const THIN = 34;
/** How tall the room between two boards is on the flat shelf, in mm. */
const BAY = 250;

/**
 * The shelf: the library seen from the front, flat, to scroll through on a phone. The same boxes as in the 3D
 * library, each with its own colour and size, lying in piles with the big ones lowest.
 */
export function ShelfView({ games }: { games: Game[] }) {
  const t = useT();
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return undefined;
    // What is inside the frame's side padding.
    const measure = () => setWidth(Math.max(0, node.clientWidth - 24));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  // How many screen pixels a millimetre takes: a little more on a phone, so the names can be read.
  const scale = width < 560 ? 0.64 : 0.6;
  const inner = Math.max(300, Math.round(width / scale) - 36);
  const shelf = useMemo(
    // What stands on its own (a game with no box) is drawn standing here too: taller than it is wide.
    () => shelve(games.map(game => { const size = sizeOf(game); return { id: game.id, size: standsAlone(game) ? { ...size, long: size.thick, thick: size.long } : { ...size, thick: Math.max(size.thick, THIN) } }; }), inner, BAY),
    [games, inner],
  );
  const byId = useMemo(() => new Map(games.map(game => [game.id, game])), [games]);
  const px = (mm: number) => Math.round(mm * scale * 10) / 10;

  return (
    <div ref={frame} className={styles.case}>
      {width > 0 && (
        <div className={styles.shelves} style={{ width: px(shelf.width), height: px(shelf.height) }}>
          {shelf.boards.map((board, index) => (
            <span key={index} className={styles.board} data-upright={board.h > board.w} style={{ left: px(board.x), bottom: px(board.y), width: px(board.w), height: px(board.h) }} />
          ))}
          {shelf.placed.map(spot => {
            const game = byId.get(spot.id);
            if (!game) return null;
            const away = textOf(game, 'heldBy').trim();
            const main = colourOf(game, 'boxColor') || `var(--c-${BOX_HUES.includes(boxHue(game)) ? boxHue(game) : 'gray'})`;
            // One colour a box: the stripe is a darker shade of it.
            const accent = `color-mix(in srgb, ${main} 72%, #000)`;
            const ink = colourOf(game, 'boxColor') ? (inkOn(colourOf(game, 'boxColor')) === 'light' ? '#fffaf0' : '#25211b') : '#fffaf0';
            const height = px(spot.h);
            const wide = px(spot.w);
            // The name is as big as the box is tall, and smaller when it is long, so it fits whole whenever it can.
            // A box too narrow for letters (a loose card) shows only its emoji.
            const bare = wide < 76;
            const fit = (wide - 30) / (game.name.length * 0.5 + 1.5);
            const style = { left: px(spot.x), bottom: px(spot.y), width: wide, height, '--box': main, '--stripe': accent, '--box-ink': ink, fontSize: bare ? Math.min(15, height * 0.62) : Math.max(9.5, Math.min(15, height * 0.56, fit)) } as CSSProperties;
            return (
              <a key={spot.id} className={styles.box} data-bare={bare} href={`#/game/${game.id}`} onClick={open(game)} style={style} data-away={away !== ''}
                aria-label={away ? `${game.name} · ${t.space.heldBy(away)}` : game.name} title={away ? `${game.name} · ${t.space.heldBy(away)}` : game.name}>
                <span className={styles.boxEmoji} aria-hidden="true">{game.emoji}</span>
                {!bare && <span className={styles.boxName}>{game.name}</span>}
              </a>
            );
          })}
        </div>
      )}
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
