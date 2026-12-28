import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Sky } from '@/components/Sky';
import { pageTitle } from '@/domain/format';
import {
  PAWN_RULES, directions, isPawnLevel, isPawnState, jumpPawn, jumps, keyOf, leavePawn, rollPawn, runPawn, startPawn, thingAt,
  type Cell, type Direction, type PawnEvent, type PawnLevel, type PawnState, type ThingKind,
} from '@/domain/pawn';
import { useT } from '@/i18n';
import { PAWN_TEXT, type PawnDictionary } from '@/i18n/pawn';
import { usePrefs } from '@/store/usePrefs';
import shell from './Bleff.module.css';
import styles from './Pawn.module.css';

// The pawn's solo game (#/peon): the game rolls the dice and only offers the moves that can be made. It fits one
// screen, on a phone and on a desk: the board takes what is left once the rest is in place. A sample for its
// publisher: it is not linked from the collection. The rules are in src/domain/pawn.ts. A sheet is a file kept out
// of git (.data/peon/*.json): where there is none, the page says so and nothing else.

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
const DIE_FACES = ['🎲', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 550;

const throwDie = () => Math.floor(Math.random() * 6) + 1;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

interface Kept { state: PawnState; seconds: number }
interface Best { hearts: number; coins: number; seconds: number }
type DiceEvent = Extract<PawnEvent, { type: 'battle' | 'chest' }>;
const gameKey = (level: PawnLevel) => `volkoteca:pawn:${level.id}`;
const bestKey = (level: PawnLevel) => `volkoteca:pawn:best:${level.id}`;
// Whoever opens the page for the first time is told what it is before anything else.
const SEEN_KEY = 'volkoteca:pawn:seen';
const withDice = (events: PawnEvent[]) => events.filter((event): event is DiceEvent => event.type === 'battle' || event.type === 'chest');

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

/** A die that spins for a moment and then shows its face. */
function useSpin(): [number | null, (then: () => void) => void] {
  const [face, setFace] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(id => { window.clearInterval(id); window.clearTimeout(id); }), []);
  const spin = (then: () => void) => {
    setFace(throwDie());
    const turning = window.setInterval(() => setFace(throwDie()), 80);
    const done = window.setTimeout(() => { window.clearInterval(turning); setFace(null); then(); }, ROLL_MS);
    timers.current.push(turning, done);
  };
  return [face, spin];
}

/**
 * A die of the move that the player throws: the chest's, or their own against a rival's. What it shows was settled
 * with the move; throwing it here is what makes it theirs.
 */
function Throw({ event, t, onDone }: { event: DiceEvent; t: PawnDictionary; onDone: () => void }) {
  // 0: waiting for the throw. 1: the player's die is out. 2: the rival's too, and the outcome.
  const [stage, setStage] = useState(0);
  const [face, spin] = useSpin();
  const battle = event.type === 'battle';
  const mine = battle ? event.pawn : event.amount;
  const throwMine = () => spin(() => {
    setStage(1);
    if (battle) window.setTimeout(() => spin(() => setStage(2)), 350);
  });
  const over = battle ? stage === 2 : stage === 1;

  return (
    <div className={styles.veil}>
      <section className={`${shell.card} surface ${styles.throw}`} role="dialog" aria-modal="true" aria-label={battle ? t.battle : t.chest}>
        <h2>{battle ? `⚔️ ${t.battle}` : `🧰 ${t.chest}`}</h2>
        <div className={styles.dice}>
          <p><span className={styles.bigDie} aria-hidden="true">{DIE_FACES[stage === 0 ? face ?? 0 : mine]}</span>{battle ? t.you : ''}</p>
          {battle && <p><span className={styles.bigDie} aria-hidden="true">{DIE_FACES[stage === 2 ? event.rival : stage === 1 ? face ?? 0 : 0]}</span>{t.rival}</p>}
        </div>
        <p className={styles.outcome} role="status">
          {!over ? ' ' : battle ? (event.won ? t.battleWon : t.battleLost) : t.chestGave(event.amount)}
        </p>
        {stage === 0
          ? <button type="button" className={shell.primary} onClick={throwMine} disabled={face !== null} autoFocus>{battle ? t.rollMine : t.rollChest}</button>
          : <button type="button" className={shell.primary} onClick={onDone} disabled={!over} autoFocus>{t.go}</button>}
      </section>
    </div>
  );
}

function Game({ level }: { level: PawnLevel }) {
  const lang = usePrefs(state => state.lang);
  const t = PAWN_TEXT[lang];
  const [kept, setKept] = useState(() => readKept(level));
  const [best, setBest] = useState(() => readBest(level));
  const [face, spin] = useSpin();
  const [armed, setArmed] = useState(false);
  const [record, setRecord] = useState(false);
  // What is over the game: what this page is (shown once to whoever arrives), or how the game is played.
  const [panel, setPanel] = useState<'about' | 'how' | null>(() => (localStorage.getItem(SEEN_KEY) === null ? 'about' : null));
  // The dice of the last move still to be thrown by the player, and what the pawn carried before it: the numbers on
  // screen wait for the throw.
  const [toThrow, setToThrow] = useState<{ before: PawnState; dice: DiceEvent[] } | null>(null);
  const { state, seconds } = kept;
  const playing = state.status === 'playing';
  const shown = toThrow ? toThrow.before : state;
  const settled = toThrow === null;

  useEffect(() => { localStorage.setItem(gameKey(level), JSON.stringify(kept)); }, [kept, level]);

  // The clock runs while the sheet is being played, the page is in view and nothing is being read over the game.
  const reading = panel !== null;
  useEffect(() => {
    if (!playing || reading) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setKept(now => ({ ...now, seconds: now.seconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, reading]);

  const play = (next: PawnState) => {
    setArmed(false);
    const dice = withDice(next.events);
    if (dice.length > 0) setToThrow({ before: state, dice });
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
    if (face !== null || state.move || !playing) return;
    const die = throwDie();
    spin(() => play(rollPawn(state, die)));
  };

  const restart = () => {
    if (playing && state.turns > 0 && !armed) { setArmed(true); return; }
    setArmed(false);
    setRecord(false);
    setToThrow(null);
    setKept({ state: startPawn(level), seconds: 0 });
  };

  const closePanel = () => { localStorage.setItem(SEEN_KEY, '1'); setPanel(null); };
  const thrown = () => setToThrow(now => (now && now.dice.length > 1 ? { ...now, dice: now.dice.slice(1) } : null));

  const ways = settled ? directions(state) : [];
  const lands = settled ? jumps(state) : [];
  const move = state.move;
  const size = level.size;
  const trail = new Set(state.trail.map(keyOf));
  const { forCoin, forHeart } = PAWN_RULES.revisits;
  const can = (d: Direction) => ways.some(one => one.dr === d.dr && one.dc === d.dc);
  const canLand = (cell: Cell) => lands.some(one => one.row === cell.row && one.col === cell.col);
  // A square next to the pawn, in a direction on offer, can be touched instead of the arrow.
  const wayTo = (cell: Cell) => ways.find(d => state.at.row + d.dr === cell.row && state.at.col + d.dc === cell.col);
  const over = !playing && settled;

  const prompt = !playing ? '' : face !== null ? t.rolling
    : !move ? t.status(state)
      : move.style === 'knight' ? t.knight(move.left)
        : move.from ? t.turnAtEdge(move.left)
          : move.style === 'straight' ? t.straight(move.left) : t.diagonal(move.left);

  return (
    <div className={styles.game}>
      <header className={styles.head}>
        <div>
          <h1>{t.title}</h1>
          <p>{level.name} · {t.sample}</p>
        </div>
        <p className={styles.clock}><span>{t.turn(state.turns + (playing ? 1 : 0))}</span><span>⏱ {clock(seconds)}</span></p>
        <button type="button" className={styles.helpButton} onClick={() => setPanel('how')} aria-label={t.help}>?</button>
      </header>

      <section className={`surface ${styles.stats}`} aria-label={level.name}>
        <p className={styles.stat} aria-label={`${t.hearts}: ${shown.hearts}`}><span aria-hidden="true">❤️</span><strong aria-hidden="true">{shown.hearts}</strong><span className={styles.name} aria-hidden="true">{t.hearts}</span></p>
        <p className={styles.stat} aria-label={`${t.coins}: ${shown.coins}`}><span aria-hidden="true">🪙</span><strong aria-hidden="true">{shown.coins}</strong><span className={styles.name} aria-hidden="true">{t.coins}</span></p>
        <p className={styles.stat} data-off={!shown.hasKey} title={t.key}><span aria-hidden="true">🗝️</span><span className={styles.name}>{t.key}</span></p>
        <p className={styles.stat} data-off={!shown.hasSword} title={t.sword}><span aria-hidden="true">🗡️</span><span className={styles.name}>{t.sword}</span></p>
        <p className={styles.stat} data-off={!shown.freed} title={shown.freed ? t.free : t.caged}><span aria-hidden="true">{shown.freed ? '🔓' : '🔒'}</span><span className={styles.name}>{shown.freed ? t.free : t.caged}</span></p>
        <p className={styles.repeats} title={t.repeats} aria-label={`${t.repeats}: ${shown.revisits} / ${forCoin + forHeart}`}>
          <span className={styles.name} aria-hidden="true">{t.repeats}</span>
          {Array.from({ length: forCoin + forHeart }, (_, index) => (
            <span key={index} className={styles.pip} data-spent={index < shown.revisits} aria-hidden="true">{index < forCoin ? '🪙' : '❤️'}</span>
          ))}
        </p>
      </section>

      <div className={styles.table}>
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
      </div>

      <section className={`surface ${styles.turn}`}>
        {playing && (
          <>
            <p className={styles.prompt} role="status" data-spare={!move && face === null && state.events.length > 0}>
              {move && <span className={styles.die} aria-hidden="true">{DIE_FACES[state.die ?? 0]}</span>}{prompt}
            </p>
            {!move && (
              <div className={styles.actions}>
                <button type="button" className={shell.primary} onClick={roll} disabled={face !== null}>
                  <span className={styles.die} aria-hidden="true">{DIE_FACES[face ?? 0]}</span>{t.roll}
                </button>
                {state.canLeave && <button type="button" className={shell.secondary} onClick={() => play(leavePawn(state))}>🏁 {t.leave}</button>}
              </div>
            )}
            {move && move.style !== 'knight' && (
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
            {move && <p className={styles.hint} data-spare={state.events.length > 0}>{t.tapSquare}</p>}
          </>
        )}
        {over && (
          <div className={styles.end} data-won={state.status === 'won'}>
            <h2>{state.status === 'won' ? t.won : state.lostBy === 'hearts' ? t.lostHearts : t.lostStuck}</h2>
            {state.status === 'won' && (
              <>
                <p className={styles.totals}><span>❤️ {state.hearts}</span><span>🪙 {state.coins}</span><span>⏱ {clock(seconds)}</span></p>
                <p className={styles.hint}>{record ? t.newBest : t.totals}</p>
              </>
            )}
          </div>
        )}
        {playing && settled && state.events.length > 0 && (
          <ul className={styles.events} aria-live="polite">
            {state.events.map((event, index) => <li key={index}>{t.event(event)}</li>)}
          </ul>
        )}
        {over && <button type="button" className={`${shell.primary} ${styles.again}`} onClick={restart}>{t.again}</button>}
        <div className={styles.foot}>
          {playing && state.turns > 0 && (
            <button type="button" className={styles.quiet} data-armed={armed} onClick={restart}>{armed ? t.sure : t.restart}</button>
          )}
          {best && <p className={styles.best}>{t.best}: ❤️ {best.hearts} · 🪙 {best.coins} · ⏱ {clock(best.seconds)}</p>}
        </div>
      </section>

      {toThrow && <Throw key={`${state.turns}-${toThrow.dice.length}`} event={toThrow.dice[0]} t={t} onDone={thrown} />}

      {panel && (
        <div className={styles.veil} onClick={closePanel}>
          <section className={`${shell.card} surface ${styles.help}`} role="dialog" aria-modal="true" aria-label={panel === 'about' ? t.aboutTitle : t.help} onClick={event => event.stopPropagation()}>
            {panel === 'about' ? (
              <>
                <h2>{t.aboutTitle}</h2>
                {t.about.map(line => <p key={line}>{line}</p>)}
                <p className={styles.credit}>{t.credit}</p>
                <button type="button" className={shell.primary} onClick={closePanel}>{t.play}</button>
              </>
            ) : (
              <>
                <h2>{t.howTitle}</h2>
                <ol>{t.how.map(line => <li key={line}>{line}</li>)}</ol>
                <p>{t.noCheat}</p>
                <button type="button" className={shell.primary} onClick={closePanel}>{t.close}</button>
                <button type="button" className={styles.quiet} onClick={() => setPanel('about')}>{t.aboutTitle}</button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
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
    <div className={styles.page}>
      <Sky />
      <nav className={styles.nav}>
        <a href="#/" className={shell.back}><Icon name="back" size={18} />{t.home}</a>
        <div className={shell.switch} role="group" aria-label={all.language}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
        </div>
      </nav>
      <main className={styles.main}>
        {level ? <Game key={level.id} level={level} /> : <p className={shell.small} data-center="true">{t.noSheets}</p>}
      </main>
    </div>
  );
}
