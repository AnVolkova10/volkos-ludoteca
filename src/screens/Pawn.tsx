import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Sky } from '@/components/Sky';
import { pageTitle } from '@/domain/format';
import {
  PAWN_RULES, directions, isPawnLevel, isPawnState, jumpPawn, jumps, keyOf, leavePawn, rollPawn, runPawn, startPawn, thingAt,
  type Cell, type Direction, type PawnLevel, type PawnState, type ThingKind,
} from '@/domain/pawn';
import { useT } from '@/i18n';
import { PAWN_TEXT } from '@/i18n/pawn';
import { usePrefs } from '@/store/usePrefs';
import shell from './Bleff.module.css';
import styles from './Pawn.module.css';

// The pawn's solo game on a phone (#/peon): the game rolls the dice and only offers the moves that can be made.
// A sample for its publisher: it is not linked from the collection. The rules are in src/domain/pawn.ts. A sheet is
// a file kept out of git (.data/peon/*.json): where there is none, the page says so and nothing else.

const SHEETS = Object.values(import.meta.glob('/.data/peon/*.json', { eager: true, import: 'default' })).filter(isPawnLevel);

// Pictograms of our own choosing: the game's drawings are not copied.
const SIGNS: Record<ThingKind, string> = {
  heart: '❤️', coin: '🪙', virus: '🦠', key: '🗝️', sword: '🗡️', chest: '🧰', cage: '🔒', enemy: '⚔️', exit: '🏁',
};
const PAD: Direction[] = [
  { dr: -1, dc: -1 }, { dr: -1, dc: 0 }, { dr: -1, dc: 1 },
  { dr: 0, dc: -1 }, { dr: 0, dc: 0 }, { dr: 0, dc: 1 },
  { dr: 1, dc: -1 }, { dr: 1, dc: 0 }, { dr: 1, dc: 1 },
];
const ARROWS: Record<string, string> = {
  '-1,-1': '↖', '-1,0': '↑', '-1,1': '↗', '0,-1': '←', '0,1': '→', '1,-1': '↙', '1,0': '↓', '1,1': '↘',
};
const DIE_FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 550;

const throwDie = () => Math.floor(Math.random() * 6) + 1;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

interface Kept { state: PawnState; seconds: number }
interface Best { hearts: number; coins: number; seconds: number }
const gameKey = (level: PawnLevel) => `volkoteca:pawn:${level.id}`;
const bestKey = (level: PawnLevel) => `volkoteca:pawn:best:${level.id}`;

function readKept(level: PawnLevel): Kept {
  try {
    const kept = JSON.parse(localStorage.getItem(gameKey(level)) ?? 'null') as Partial<Kept> | null;
    // A game kept before the sheet changed is not picked up: the board would not match.
    if (kept && isPawnState(kept.state) && JSON.stringify(kept.state.level) === JSON.stringify(level)) {
      return { state: kept.state, seconds: typeof kept.seconds === 'number' ? kept.seconds : 0 };
    }
  } catch { /* nothing kept, or not a game: a new one */ }
  return { state: startPawn(level), seconds: 0 };
}

function readBest(level: PawnLevel): Best | null {
  try {
    const best = JSON.parse(localStorage.getItem(bestKey(level)) ?? 'null') as Partial<Best> | null;
    if (best && typeof best.hearts === 'number' && typeof best.coins === 'number' && typeof best.seconds === 'number') return best as Best;
  } catch { /* no record yet */ }
  return null;
}

/** More of what is carried on wins; with the same, the faster one. */
const beats = (a: Best, b: Best | null) =>
  !b || a.hearts + a.coins > b.hearts + b.coins || (a.hearts + a.coins === b.hearts + b.coins && a.seconds < b.seconds);

function Game({ level }: { level: PawnLevel }) {
  const lang = usePrefs(state => state.lang);
  const t = PAWN_TEXT[lang];
  const [kept, setKept] = useState(() => readKept(level));
  const [best, setBest] = useState(() => readBest(level));
  const [rolling, setRolling] = useState<number | null>(null);
  const [armed, setArmed] = useState(false);
  const [record, setRecord] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const { state, seconds } = kept;
  const playing = state.status === 'playing';

  useEffect(() => { localStorage.setItem(gameKey(level), JSON.stringify(kept)); }, [kept, level]);

  // The clock runs while the sheet is being played and the page is in view.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setKept(now => ({ ...now, seconds: now.seconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const play = (next: PawnState) => {
    setArmed(false);
    if (next.status === 'won') {
      const mark = { hearts: next.hearts, coins: next.coins, seconds };
      if (beats(mark, best)) {
        localStorage.setItem(bestKey(level), JSON.stringify(mark));
        setBest(mark);
        setRecord(true);
      }
    }
    setKept(now => ({ ...now, state: next }));
  };

  const roll = () => {
    if (rolling !== null || state.move || !playing) return;
    const die = throwDie();
    setRolling(throwDie());
    const spin = window.setInterval(() => setRolling(throwDie()), 80);
    timer.current = window.setTimeout(() => {
      window.clearInterval(spin);
      setRolling(null);
      play(rollPawn(state, die));
    }, ROLL_MS);
  };

  const restart = () => {
    if (playing && state.turns > 0 && !armed) { setArmed(true); return; }
    setArmed(false);
    setRecord(false);
    setKept({ state: startPawn(level), seconds: 0 });
  };

  const ways = directions(state);
  const lands = jumps(state);
  const move = state.move;
  const size = level.size;
  const trail = new Set(state.trail.map(keyOf));
  const { forCoin, forHeart } = PAWN_RULES.revisits;
  const can = (d: Direction) => ways.some(one => one.dr === d.dr && one.dc === d.dc);
  const canLand = (cell: Cell) => lands.some(one => one.row === cell.row && one.col === cell.col);
  // A square next to the pawn, in a direction on offer, can be touched instead of the arrow.
  const wayTo = (cell: Cell) => ways.find(d => state.at.row + d.dr === cell.row && state.at.col + d.dc === cell.col);

  const prompt = !playing ? '' : rolling !== null ? t.rolling
    : !move ? t.status(state)
      : move.style === 'knight' ? t.knight(move.left)
        : move.from ? t.turnAtEdge(move.left)
          : move.style === 'straight' ? t.straight(move.left) : t.diagonal(move.left);

  return (
    <>
      <header className={styles.head}>
        <h1>{t.title}</h1>
        <p>{level.name} · {t.sample}</p>
      </header>

      <section className={`${shell.card} surface ${styles.stats}`} aria-label={level.name}>
        <p className={styles.stat}><span aria-hidden="true">❤️</span><strong>{state.hearts}</strong><span className={styles.name}>{t.hearts}</span></p>
        <p className={styles.stat}><span aria-hidden="true">🪙</span><strong>{state.coins}</strong><span className={styles.name}>{t.coins}</span></p>
        <p className={styles.stat} data-off={!state.hasKey}><span aria-hidden="true">🗝️</span><span className={styles.name}>{t.key}</span></p>
        <p className={styles.stat} data-off={!state.hasSword}><span aria-hidden="true">🗡️</span><span className={styles.name}>{t.sword}</span></p>
        <p className={styles.stat} data-off={!state.freed}><span aria-hidden="true">{state.freed ? '🔓' : '🔒'}</span><span className={styles.name}>{state.freed ? t.free : t.caged}</span></p>
        <p className={styles.repeats} aria-label={`${t.repeats}: ${state.revisits} / ${forCoin + forHeart}`}>
          <span className={styles.name}>{t.repeats}</span>
          {Array.from({ length: forCoin + forHeart }, (_, index) => (
            <span key={index} className={styles.pip} data-spent={index < state.revisits} aria-hidden="true">{index < forCoin ? '🪙' : '❤️'}</span>
          ))}
        </p>
        <p className={styles.clock}><span>{t.turn(state.turns + (playing ? 1 : 0))}</span><span>{clock(seconds)}</span></p>
      </section>

      <div className={styles.board} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {Array.from({ length: size * size }, (_, index) => {
          const cell = { row: Math.floor(index / size), col: index % size };
          const key = keyOf(cell);
          const here = state.at.row === cell.row && state.at.col === cell.col;
          const thing = thingAt(level, cell);
          const spent = thing !== null && state.taken.includes(key);
          const target = canLand(cell);
          const way = move && move.style !== 'knight' ? wayTo(cell) : undefined;
          const sign = here ? '♟' : thing ? (thing.kind === 'cage' && state.freed ? '🔓' : SIGNS[thing.kind]) : '';
          const what = here ? t.thing.pawn : thing ? t.thing[thing.kind] : '';
          const touch = target ? () => play(jumpPawn(state, cell, throwDie)) : way ? () => play(runPawn(state, way, throwDie)) : undefined;
          return (
            <button
              key={key} type="button" className={styles.cell} disabled={!touch} onClick={touch}
              data-dark={(cell.row + cell.col) % 2 === 1} data-used={state.used.includes(key)} data-trail={trail.has(key)}
              data-here={here} data-target={Boolean(touch)} data-spent={spent && !here}
              aria-label={t.square(cell.row, cell.col, what)}
            >
              <span aria-hidden="true">{sign}</span>
              {thing?.amount && !here && !spent ? <small aria-hidden="true">+{thing.amount}</small> : null}
            </button>
          );
        })}
      </div>

      {playing && (
        <section className={`${shell.card} surface ${styles.turn}`}>
          <p className={styles.prompt} role="status">{prompt}</p>
          {!move && (
            <>
              <button type="button" className={shell.primary} onClick={roll} disabled={rolling !== null}>
                <span className={styles.die} aria-hidden="true">{DIE_FACES[rolling ?? state.die ?? 0] || '🎲'}</span>{t.roll}
              </button>
              {state.canLeave && (
                <>
                  <button type="button" className={shell.secondary} onClick={() => play(leavePawn(state))}>🏁 {t.leave}</button>
                  <p className={shell.small} data-center="true">{t.keepPlaying}</p>
                </>
              )}
            </>
          )}
          {move && (
            <div className={styles.choose}>
              <span className={styles.die} aria-hidden="true">{DIE_FACES[state.die ?? 0]}</span>
              {move.style === 'knight'
                ? <p className={shell.small}>{t.pick}</p>
                : (
                  <div className={styles.pad} role="group" aria-label={t.pick}>
                    {PAD.map(d => (d.dr === 0 && d.dc === 0
                      ? <span key="middle" className={styles.left} aria-hidden="true">{move.left}</span>
                      : (
                        <button key={`${d.dr},${d.dc}`} type="button" disabled={!can(d)} aria-label={t.direction(d.dr, d.dc)} onClick={() => play(runPawn(state, d, throwDie))}>
                          {ARROWS[`${d.dr},${d.dc}`]}
                        </button>
                      )))}
                  </div>
                )}
            </div>
          )}
        </section>
      )}

      {state.events.length > 0 && (
        <ul className={styles.events} aria-live="polite">
          {state.events.map((event, index) => <li key={index}>{t.event(event)}</li>)}
        </ul>
      )}

      {!playing && (
        <section className={`${shell.card} surface ${styles.end}`} data-center="true" data-won={state.status === 'won'}>
          <h2>{state.status === 'won' ? t.won : state.lostBy === 'hearts' ? t.lostHearts : t.lostStuck}</h2>
          {state.status === 'won' && (
            <>
              <p className={styles.totals}><span>❤️ {state.hearts}</span><span>🪙 {state.coins}</span><span>⏱ {clock(seconds)}</span></p>
              <p className={shell.small} data-center="true">{record ? t.newBest : t.totals}</p>
            </>
          )}
        </section>
      )}

      {(!playing || state.turns > 0) && (
        <button type="button" className={playing ? shell.secondary : shell.primary} data-armed={armed} onClick={restart}>
          {armed ? t.sure : playing ? t.restart : t.again}
        </button>
      )}

      {best && <p className={shell.small} data-center="true">{t.best}: ❤️ {best.hearts} · 🪙 {best.coins} · ⏱ {clock(best.seconds)}</p>}

      <section className={shell.how}>
        <h2>{t.howTitle}</h2>
        <ol>{t.how.map(line => <li key={line}>{line}</li>)}</ol>
        <p className={styles.note}>{t.noCheat}</p>
        <p className={styles.note}>{t.credit}</p>
      </section>
    </>
  );
}

export default function Pawn() {
  const all = useT();
  const { lang, setLang } = usePrefs();
  const t = PAWN_TEXT[lang];
  const level = SHEETS[0];

  useEffect(() => { document.title = pageTitle(t.title); }, [t]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <div className={shell.page}>
      <Sky />
      <nav className={shell.nav}>
        <a href="#/" className={shell.back}><Icon name="back" size={18} />{t.home}</a>
        <div className={shell.switch} role="group" aria-label={all.language}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
        </div>
      </nav>
      <main className={shell.main}>
        {level ? <Game key={level.id} level={level} /> : <p className={shell.small} data-center="true">{t.noSheets}</p>}
      </main>
    </div>
  );
}
