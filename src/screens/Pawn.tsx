import { useEffect, useRef, useState } from 'react';
import '@fontsource-variable/bodoni-moda/opsz.css';
import '@fontsource-variable/bodoni-moda/opsz-italic.css';
import '@fontsource-variable/caveat/wght.css';
import { useRoute } from '@/app/router';
import { openSealed } from '@/app/sealed';
import { useTheme } from '@/app/theme';
import { Confetti, useWinBurst } from '@/components/Confetti';
import { Icon } from '@/components/Icon';
import { pageTitle } from '@/domain/format';
import {
  PAWN_RULES, directions, isPawnLevel, isPawnState, jumpPawn, jumps, keyOf, leavePawn, rollPawn, runPawn, startPawn, thingAt, wayOf,
  type Cell, type Direction, type PawnEvent, type PawnLevel, type PawnState,
} from '@/domain/pawn';
import { useT } from '@/i18n';
import { pawnEn, type PawnDictionary } from '@/i18n/pawn.en';
import { pawnEs } from '@/i18n/pawn.es';
import { usePrefs } from '@/store/usePrefs';
import shell from './Bleff.module.css';
import styles from './Pawn.module.css';
import { Die, PenCross, PenRing, Sign, type SignName } from './PawnArt';

// The pawn's solo game (#/peon): the game rolls the dice and only offers the moves that can be made. It fits one
// screen, on a phone and on a desk: the board takes what is left once the rest is in place. It looks like what the
// game is, a printed sheet played with a pen: white paper, signs in black ink, and in blue everything the player
// does. A sample for its publisher: it is not linked from the collection. The rules are in src/domain/pawn.ts.
//
// A sheet is the publisher's, and is kept out of git (.data/peon/*.json): on this computer the page reads it from
// there. Published, the sheets travel sealed (scripts/seal-pawn.mjs) and open only with the key in the link,
// `#/peon?llave=…`; without it the page says there is no sheet, and nothing else.

const LOCAL = Object.values(import.meta.glob('/.data/peon/*.json', { eager: true, import: 'default' })).filter(isPawnLevel);
const KEY_KEY = 'volkoteca:pawn:key';
type Found = { is: 'loading' } | { is: 'none' } | { is: 'over' } | { is: 'ready'; level: PawnLevel };
const local = (): Found => (LOCAL[0] ? { is: 'ready', level: LOCAL[0] } : { is: 'none' });

/** The sheet to play: the sealed one the link's key opens, or the one kept on this computer. */
function useSheet(): Found {
  const { params } = useRoute();
  // A key in the link is tried first. One used before on this device is kept, so the page opens again without it.
  const key = params.llave ?? (LOCAL.length > 0 ? '' : localStorage.getItem(KEY_KEY) ?? '');
  const [found, setFound] = useState<Found>(() => (key ? { is: 'loading' } : local()));
  useEffect(() => {
    if (!key) return undefined;
    let left = false;
    openSealed(`${import.meta.env.BASE_URL}peon/hojas.sealed`, key)
      .then(opened => {
        if (left) return;
        const { until, sheets } = opened as { until?: string | null; sheets?: unknown[] };
        const level = (sheets ?? []).find(isPawnLevel);
        if (!level) { setFound(local()); return; }
        localStorage.setItem(KEY_KEY, key);
        // Sealed for a while: after its last day, by the calendar of Buenos Aires, the sample is no longer shown.
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
        setFound(until && today > until ? { is: 'over' } : { is: 'ready', level });
      })
      .catch(() => { if (!left) setFound(local()); });
    return () => { left = true; };
  }, [key]);
  return found;
}

const PAD: Direction[] = [
  { dr: -1, dc: -1 }, { dr: -1, dc: 0 }, { dr: -1, dc: 1 },
  { dr: 0, dc: -1 }, { dr: 0, dc: 0 }, { dr: 0, dc: 1 },
  { dr: 1, dc: -1 }, { dr: 1, dc: 0 }, { dr: 1, dc: 1 },
];
/** How far the arrow that points up turns to point this way. */
const degreesOf = (d: Direction) => (Math.atan2(d.dc, -d.dr) * 180) / Math.PI;

// Whoever asked for less motion gets the game without waits: the die and the pawn are where they end at once.
const CALM = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROLL_MS = CALM ? 0 : 900;
const STEP_MS = CALM ? 0 : 200;
const JUMP_MS = CALM ? 0 : 440;

const PAWN_TEXT: Record<'en' | 'es', PawnDictionary> = { en: pawnEn, es: pawnEs };

const throwDie = () => Math.floor(Math.random() * 6) + 1;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

interface Kept { state: PawnState; seconds: number }
interface Best { hearts: number; coins: number; seconds: number }
type DiceEvent = Extract<PawnEvent, { type: 'battle' | 'chest' }>;
/**
 * A move being shown: the pawn walks its squares one by one (`index` of them so far), and stops where a die has to
 * be thrown (`asked` is how many squares have been asked for theirs).
 */
interface Playback { before: PawnState; steps: Cell[]; index: number; asked: number; pending: DiceEvent[]; jump: boolean }
/** The line the pen has drawn in this turn. */
interface Stroke { points: Cell[]; jump: boolean }

const gameKey = (level: PawnLevel) => `volkoteca:pawn:${level.id}`;
const bestKey = (level: PawnLevel) => `volkoteca:pawn:best:${level.id}`;
// Whoever opens the page for the first time is told what it is before anything else.
const SEEN_KEY = 'volkoteca:pawn:seen';
const isDice = (event: PawnEvent): event is DiceEvent => event.type === 'battle' || event.type === 'chest';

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

/** What the pen notes beside a square as the pawn steps on it. A die thrown there tells its own story. */
function noteOf(event: PawnEvent): { text: string; sign: SignName }[] {
  switch (event.type) {
    case 'heart': return [{ text: `+${event.amount}`, sign: 'heart' }];
    case 'coin': return [{ text: `+${event.amount}`, sign: 'coin' }];
    case 'virus': return [{ text: '−1', sign: 'heart' }];
    case 'key': return [{ text: '+', sign: 'key' }];
    case 'sword': return [{ text: '+', sign: 'sword' }];
    case 'paidCage': return [{ text: `−${event.amount}`, sign: 'coin' }];
    case 'unarmed': return [{ text: '−1', sign: 'heart' }, { text: '−1', sign: 'coin' }];
    case 'revisit': return [{ text: '−1', sign: event.paid === 'coin' ? 'coin' : 'heart' }];
    default: return [];
  }
}

/**
 * An arrow of pen from the pawn to a square, in the board's own units (a square is 1): its shaft, straight or arched
 * over what a jump passes, and the two strokes of its head.
 */
function arrowOf(from: Cell, to: Cell, arched: boolean): { shaft: string; head: string } {
  const [x1, y1, x2, y2] = [from.col + 0.5, from.row + 0.5, to.col + 0.5, to.row + 0.5];
  // The point the shaft bends towards: on a straight arrow, its own middle.
  const bend = arched ? { x: (x1 + x2) / 2 + (y2 - y1) * 0.22, y: (y1 + y2) / 2 - (x2 - x1) * 0.22 } : { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  const unit = (dx: number, dy: number) => { const length = Math.hypot(dx, dy) || 1; return { x: dx / length, y: dy / length }; };
  const leaving = unit(bend.x - x1, bend.y - y1);
  const arriving = unit(x2 - bend.x, y2 - bend.y);
  // It starts clear of the pawn and stops a little short of the middle of the square.
  const start = { x: x1 + leaving.x * 0.46, y: y1 + leaving.y * 0.46 };
  const tip = { x: x2 + arriving.x * 0.1, y: y2 + arriving.y * 0.1 };
  const barb = (turn: number) => {
    const angle = Math.atan2(arriving.y, arriving.x) + turn;
    return `${(tip.x + Math.cos(angle) * 0.24).toFixed(3)} ${(tip.y + Math.sin(angle) * 0.24).toFixed(3)}`;
  };
  const at = (point: { x: number; y: number }) => `${point.x.toFixed(3)} ${point.y.toFixed(3)}`;
  return {
    shaft: arched ? `M${at(start)}Q${at(bend)} ${at(tip)}` : `M${at(start)}L${at(tip)}`,
    head: `M${barb(2.55)}L${at(tip)}L${barb(-2.55)}`,
  };
}

/** Something to do a little later, forgotten if the page is left first. */
function useLater() {
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(id => window.clearTimeout(id)), []);
  return (run: () => void, ms: number) => { timers.current.push(window.setTimeout(run, ms)); };
}

/** A number written by hand: when it changes, the old one is struck out and the new one written after it. */
function Written({ value }: { value: number }) {
  const [pair, setPair] = useState<{ now: number; before: number | null }>({ now: value, before: null });
  if (pair.now !== value) setPair({ now: value, before: pair.now });
  const change = pair.before === null ? 'first' : `${pair.before}>${pair.now}`;
  return (
    <span className={styles.written} aria-hidden="true">
      {pair.before !== null && <s key={`was:${change}`}>{pair.before}</s>}
      <b key={`is:${change}`} data-new={pair.before !== null}>{pair.now}</b>
    </span>
  );
}

/**
 * A die of the move that the player throws: the chest's, or their own against a rival's. What it shows was settled
 * with the move; throwing it here is what makes it theirs.
 */
function Throw({ event, t, onDone }: { event: DiceEvent; t: PawnDictionary; onDone: () => void }) {
  // 0: waiting for the throw. 1: the player's die is in the air. 2: it is out, and the rival's in the air. 3: all out.
  const [stage, setStage] = useState(0);
  const later = useLater();
  const battle = event.type === 'battle';
  const mine = battle ? event.pawn : event.amount;
  const throwMine = () => {
    setStage(1);
    later(() => {
      if (!battle) { setStage(3); return; }
      setStage(2);
      later(() => setStage(3), ROLL_MS);
    }, ROLL_MS);
  };
  const out = stage === 3;

  return (
    <div className={styles.veil}>
      <section className={`${styles.slip} ${styles.throw}`} role="dialog" aria-modal="true" aria-label={battle ? t.battle : t.chest}>
        <h2><Sign name={battle ? 'enemy' : 'chest'} size={26} />{battle ? t.battle : t.chest}</h2>
        <div className={styles.dice}>
          <p data-idle={stage === 0}><Die value={stage >= 1 ? mine : 1} throws={stage >= 1 ? 1 : 0} className={styles.bigDie} />{battle ? t.you : ''}</p>
          {battle && <p data-idle={stage < 2}><Die dark value={stage >= 2 ? event.rival : 1} throws={stage >= 2 ? 1 : 0} className={styles.bigDie} />{t.rival}</p>}
        </div>
        <p className={styles.outcome} role="status">
          {!out ? ' ' : battle ? (event.won ? t.battleWon : t.battleLost) : t.chestGave(event.amount)}
        </p>
        {stage === 0
          ? <button type="button" className={styles.ink} onClick={throwMine} autoFocus>{battle ? t.rollMine : t.rollChest}</button>
          : <button type="button" className={styles.ink} onClick={onDone} disabled={!out}>{t.go}</button>}
      </section>
    </div>
  );
}

function Game({ level }: { level: PawnLevel }) {
  const lang = usePrefs(state => state.lang);
  const t = PAWN_TEXT[lang];
  const later = useLater();
  // Each game started on this page has a number: a die still in the air when the sheet is started over belongs to
  // the game before, and is not played.
  const round = useRef(0);
  const [kept, setKept] = useState(() => readKept(level));
  const [best, setBest] = useState(() => readBest(level));
  const [cast, setCast] = useState(() => ({ value: kept.state.die ?? 1, throws: 0 }));
  const [rolling, setRolling] = useState(false);
  const [armed, setArmed] = useState(false);
  const [record, setRecord] = useState(false);
  // What is over the game: what this page is (shown once to whoever arrives), or how the game is played.
  const [panel, setPanel] = useState<'about' | 'how' | null>(() => (localStorage.getItem(SEEN_KEY) === null ? 'about' : null));
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [stroke, setStroke] = useState<Stroke | null>(null);
  const { state, seconds } = kept;
  const playing = state.status === 'playing';
  const settled = playback === null;
  // While a move is shown, the numbers on the sheet are the ones from before it: they are written when it ends.
  const shown = playback ? playback.before : state;

  useEffect(() => { localStorage.setItem(gameKey(level), JSON.stringify(kept)); }, [kept, level]);

  // The clock runs while the sheet is being played, the page is in view and nothing is being read over the game.
  const reading = panel !== null;
  useEffect(() => {
    if (!playing || reading) return undefined;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') setKept(now => ({ ...now, seconds: now.seconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, reading]);

  // The move being shown goes on by itself: a step, then what the square asks for, then the next step.
  const events = state.events;
  useEffect(() => {
    if (!playback || playback.pending.length > 0) return undefined;
    const arriving = playback.asked < playback.index;
    const wait = playback.index === 0 ? 30 : arriving ? (playback.jump ? JUMP_MS : STEP_MS) : 140;
    const id = window.setTimeout(() => setPlayback(now => {
      if (!now) return now;
      if (now.asked < now.index) {
        const here = keyOf(now.steps[now.index - 1]);
        const pending = events.filter(isDice).filter(event => keyOf(event.cell) === here);
        if (pending.length > 0) return { ...now, asked: now.index, pending };
      }
      if (now.index >= now.steps.length) return null;
      return { ...now, asked: now.index, index: now.index + 1 };
    }), wait);
    return () => window.clearTimeout(id);
  }, [playback, events]);

  const play = (next: PawnState) => {
    setArmed(false);
    const knight = state.move?.style === 'knight';
    const moved = next.at.row !== state.at.row || next.at.col !== state.at.col;
    const steps = !moved ? [] : knight || next.trail.length === 0 ? [next.at] : next.trail;
    if (steps.length > 0) {
      setPlayback({ before: state, steps, index: 0, asked: 0, pending: [], jump: knight });
      setStroke(now => ({ points: [...(now?.points ?? [state.at]), ...steps], jump: knight }));
    }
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

  const canRoll = playing && settled && !rolling && !state.move;
  const roll = () => {
    if (!canRoll) return;
    const die = throwDie();
    setRolling(true);
    setStroke(null);
    setCast(now => ({ value: die, throws: now.throws + 1 }));
    const mine = round.current;
    later(() => {
      if (round.current !== mine) return;
      setRolling(false);
      play(rollPawn(state, die));
    }, ROLL_MS);
  };

  const restart = () => {
    if (playing && state.turns > 0 && !armed) { setArmed(true); return; }
    round.current += 1;
    setArmed(false);
    setRolling(false);
    setRecord(false);
    setPlayback(null);
    setStroke(null);
    setKept({ state: startPawn(level), seconds: 0 });
  };

  const closePanel = () => { localStorage.setItem(SEEN_KEY, '1'); setPanel(null); };
  const thrown = () => setPlayback(now => (now ? { ...now, pending: now.pending.slice(1) } : now));

  const ways = settled ? directions(state) : [];
  const lands = settled ? jumps(state) : [];
  const move = state.move;
  const size = level.size;
  const { forCoin, forHeart } = PAWN_RULES.revisits;
  const can = (d: Direction) => ways.some(one => one.dr === d.dr && one.dc === d.dc);
  const canLand = (cell: Cell) => lands.some(one => one.row === cell.row && one.col === cell.col);
  // Where each direction on offer would take the pawn, square by square: an arrow is drawn along it, and any square
  // under the arrow can be touched to go that way.
  const paths = ways.map(d => ({ d, cells: wayOf(state, d) })).filter(path => path.cells.length > 0);
  const wayAt = new Map<string, Direction>();
  paths.forEach(path => path.cells.forEach(cell => wayAt.set(keyOf(cell), path.d)));
  // The arrows of this choice: straight along a run, or an arc to where a jump lands.
  const arrows = [
    ...paths.map(path => arrowOf(state.at, path.cells[path.cells.length - 1], false)),
    ...lands.map(cell => arrowOf(state.at, cell, true)),
  ];
  const over = !playing && settled;
  // Confetti when the sheet is won: paper, in the ballpoint's blue and the print's black.
  const burst = useWinBurst(over && state.status === 'won');

  // Where the move being shown has got to: the squares walked, where the pawn stands, and how much line is drawn.
  const walked = new Set((playback ? playback.steps.slice(0, playback.index) : []).map(keyOf));
  const at = !playback ? state.at : playback.index === 0 ? playback.before.at : playback.steps[playback.index - 1];
  const reached = (list: string[], before: string[] | undefined, key: string) => list.includes(key) && (!before || before.includes(key) || walked.has(key));
  const drawn = stroke ? stroke.points.slice(0, stroke.points.length - (playback ? playback.steps.length - playback.index : 0)) : [];

  // What the last move did, each thing said once: the same thing three times over is noted «×3».
  const told = [...events.reduce((seen, event) => seen.set(t.event(event), (seen.get(t.event(event)) ?? 0) + 1), new Map<string, number>())];
  // One short line, the same while the die is in the air: nothing under it moves.
  const prompt = !playing ? ''
    : !move ? t.status(state)
      : move.style === 'knight' ? t.knight(move.left)
        : move.from ? t.turnAtEdge(move.left)
          : move.style === 'straight' ? t.straight(move.left) : t.diagonal(move.left);

  return (
    <div className={styles.game}>
      <Confetti burst={burst} colours={['#2440c9', '#14161b', '#2440c9', '#9aa0ac']} />
      <header className={styles.head}>
        <div>
          <h1>{t.title}</h1>
          <p>{level.name}<span className={styles.scribble}>{t.sample}</span></p>
        </div>
        <p className={styles.clock}><span>{t.turn(state.turns + (playing ? 1 : 0))}</span><span><Sign name="clock" size={14} />{clock(seconds)}</span></p>
        <button type="button" className={styles.helpButton} onClick={() => setPanel('how')} aria-label={t.help}>?</button>
      </header>

      <section className={styles.stats} aria-label={level.name}>
        <p className={styles.stat} aria-label={`${t.hearts}: ${shown.hearts}`}><Sign name="heart" className={styles.sign} /><Written value={shown.hearts} /><span className={styles.name} aria-hidden="true">{t.hearts}</span></p>
        <p className={styles.stat} aria-label={`${t.coins}: ${shown.coins}`}><Sign name="coin" className={styles.sign} /><Written value={shown.coins} /><span className={styles.name} aria-hidden="true">{t.coins}</span></p>
        <p className={styles.stat} data-off={!shown.hasKey} title={t.key}><span className={styles.held}><Sign name="key" className={styles.sign} />{shown.hasKey && <PenRing />}</span><span className={styles.name}>{t.key}</span></p>
        <p className={styles.stat} data-off={!shown.hasSword} title={t.sword}><span className={styles.held}><Sign name="sword" className={styles.sign} />{shown.hasSword && <PenRing />}</span><span className={styles.name}>{t.sword}</span></p>
        <p className={styles.stat} data-off={!shown.freed} title={shown.freed ? t.free : t.caged}><span className={styles.held}><Sign name="cage" className={styles.sign} />{shown.freed && <PenRing />}</span><span className={styles.name}>{shown.freed ? t.free : t.caged}</span></p>
        <p className={styles.repeats} title={t.repeats} aria-label={`${t.repeats}: ${shown.revisits} / ${forCoin + forHeart}`}>
          <span className={styles.name} aria-hidden="true">{t.repeats}</span>
          {Array.from({ length: forCoin + forHeart }, (_, index) => (
            <span key={index} className={styles.pip} data-spent={index < shown.revisits} aria-hidden="true">
              <Sign name={index < forCoin ? 'coin' : 'heart'} />{index < shown.revisits && <PenCross />}
            </span>
          ))}
        </p>
      </section>

      <div className={styles.table}>
        <div className={styles.board} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {Array.from({ length: size * size }, (_, index) => {
            const cell = { row: Math.floor(index / size), col: index % size };
            const key = keyOf(cell);
            const here = at.row === cell.row && at.col === cell.col;
            const thing = thingAt(level, cell);
            const spent = thing !== null && reached(state.taken, playback?.before.taken, key);
            const target = canLand(cell);
            const way = wayAt.get(key);
            const what = here ? t.thing.pawn : thing ? t.thing[thing.kind] : '';
            const touch = target ? () => play(jumpPawn(state, cell, throwDie)) : way ? () => play(runPawn(state, way, throwDie)) : undefined;
            return (
              <button
                key={key} type="button" className={styles.cell} disabled={!touch} onClick={touch}
                data-dark={(cell.row + cell.col) % 2 === 1} data-target={Boolean(touch)} data-spent={spent} data-here={here}
                aria-label={t.square(cell.row, cell.col, what)}
              >
                {thing && <Sign name={thing.kind} className={styles.sign} />}
                {thing?.amount && !spent ? <small aria-hidden="true">+{thing.amount}</small> : null}
              </button>
            );
          })}

          {/* What the pen has left on the sheet: a mark on every square used, and the line of this turn. */}
          <svg className={styles.pen} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            <filter id="pawn-hand" filterUnits="userSpaceOnUse" x="0" y="0" width={size} height={size}>
              <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="4" result="grain" />
              <feDisplacementMap in="SourceGraphic" in2="grain" scale="0.07" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <g filter="url(#pawn-hand)">
              {Array.from({ length: size * size }, (_, index) => {
                const cell = { row: Math.floor(index / size), col: index % size };
                const key = keyOf(cell);
                // Not under the pawn: the mark shows when it leaves.
                if (!reached(state.used, playback?.before.used, key) || (at.row === cell.row && at.col === cell.col)) return null;
                const x = cell.col + 0.5;
                const y = cell.row + 0.5;
                // Each mark leans its own way, always the same one: a hand does not repeat itself.
                const lean = (((cell.row * 7 + cell.col * 13) % 5) - 2) * 5;
                // Where there was something, one stroke through it; on a bare square, a small cross.
                return thingAt(level, cell)
                  ? <path key={key} className={styles.mark} pathLength={1} transform={`rotate(${lean} ${x} ${y})`} d={`M${x - 0.32} ${y + 0.2}L${x + 0.32} ${y - 0.2}`} />
                  : (
                    <g key={key} transform={`rotate(${lean} ${x} ${y})`}>
                      <path className={styles.mark} pathLength={1} d={`M${x - 0.13} ${y - 0.12}L${x + 0.13} ${y + 0.13}`} />
                      <path className={styles.mark} pathLength={1} d={`M${x + 0.12} ${y - 0.13}L${x - 0.12} ${y + 0.12}`} />
                    </g>
                  );
              })}
              {drawn.slice(1).map((point, index) => {
                const from = drawn[index];
                const [x1, y1, x2, y2] = [from.col + 0.5, from.row + 0.5, point.col + 0.5, point.row + 0.5];
                // A jump is an arc over the squares in between; a step, a line through them.
                const d = stroke?.jump
                  ? `M${x1} ${y1}Q${(x1 + x2) / 2 + (y2 - y1) * 0.22} ${(y1 + y2) / 2 - (x2 - x1) * 0.22} ${x2} ${y2}`
                  : `M${x1} ${y1}L${x2} ${y2}`;
                return <path key={`${index}:${keyOf(point)}`} className={styles.route} data-jump={stroke?.jump} pathLength={1} d={d} />;
              })}
            </g>
            {/* The arrows move all the while: they stay out of the hand's tremble, which would be drawn again each frame. */}
            {arrows.map(arrow => (
              <g key={arrow.shaft} className={styles.way}>
                <path className={styles.shaft} d={arrow.shaft} />
                <path d={arrow.head} />
              </g>
            ))}
          </svg>

          <span
            className={styles.piece} data-jump={playback?.jump ?? false} aria-hidden="true"
            style={{ width: `${100 / size}%`, height: `${100 / size}%`, transform: `translate(${at.col * 100}%, ${at.row * 100}%)` }}
          >
            <Sign key={playback?.jump ? keyOf(at) : 'pawn'} name="pawn" />
          </span>

          {playback && events.map((event, index) => {
            const notes = noteOf(event);
            if (notes.length === 0 || !walked.has(keyOf(event.cell))) return null;
            const above = events.slice(0, index).filter(other => keyOf(other.cell) === keyOf(event.cell) && noteOf(other).length > 0).length;
            return (
              <span key={index} className={styles.note} style={{ left: `${((event.cell.col + 0.5) / size) * 100}%`, top: `${((event.cell.row - above * 0.42) / size) * 100}%` }} aria-hidden="true">
                {notes.map(note => <span key={note.sign}>{note.text}<Sign name={note.sign} /></span>)}
              </span>
            );
          })}
        </div>
      </div>

      <section className={styles.turn}>
        {playing && (
          <div className={styles.cast}>
            {/* The die can be picked up as well as the button beside it: the same throw. */}
            <span className={styles.hand} data-ready={canRoll} onClick={roll}><Die value={cast.value} throws={cast.throws} /></span>
            {/* While the pawn is still walking, what comes after is not told yet. */}
            <div className={styles.say} data-busy={!settled}>
              <p className={styles.prompt} role="status">{prompt}</p>
              {/* What is done next takes the same room whatever it is: a button to press, or where to touch. */}
              <div className={styles.slot}>
              {!move && (
                <div className={styles.actions}>
                  <button type="button" className={styles.ink} onClick={roll} disabled={!canRoll}>{t.roll}</button>
                  {state.canLeave && (
                    <button type="button" className={styles.plain} onClick={() => play(leavePawn(state))} disabled={!settled || rolling}><Sign name="exit" size={18} />{t.leave}</button>
                  )}
                </div>
              )}
              {move && move.style !== 'knight' && (
                <div className={styles.pad} role="group" aria-label={t.pick}>
                  {PAD.map(d => (d.dr === 0 && d.dc === 0
                    ? <span key="middle" className={styles.left} aria-hidden="true">{move.left}</span>
                    : (
                      <button key={`${d.dr},${d.dc}`} type="button" disabled={!can(d)} aria-label={t.direction(d.dr, d.dc)} onClick={() => play(runPawn(state, d, throwDie))}>
                        <span style={{ rotate: `${degreesOf(d)}deg` }}><Sign name="arrow" size={20} /></span>
                      </button>
                    )))}
                </div>
              )}
              {move && <p className={styles.hint}>{t.tapSquare}</p>}
              </div>
            </div>
          </div>
        )}
        {over && (
          <div className={styles.end} data-won={state.status === 'won'}>
            <h2>{state.status === 'won' ? t.won : state.lostBy === 'hearts' ? t.lostHearts : t.lostStuck}</h2>
            {state.status === 'won' && (
              <>
                <p className={styles.totals}><span><Sign name="heart" />{state.hearts}</span><span><Sign name="coin" />{state.coins}</span><span><Sign name="clock" />{clock(seconds)}</span></p>
                <p className={styles.hint}>{record ? t.newBest : t.totals}</p>
              </>
            )}
          </div>
        )}
        {playing && settled && events.length > 0 && (
          <ul className={styles.events} aria-live="polite">
            {told.map(([text, times]) => <li key={text}>{text}{times > 1 ? ` ×${times}` : ''}</li>)}
          </ul>
        )}
        {over && <button type="button" className={`${styles.ink} ${styles.again}`} onClick={restart}>{t.again}</button>}
        <div className={styles.foot}>
          {playing && state.turns > 0 && (
            <button type="button" className={styles.quiet} data-armed={armed} onClick={restart}>{armed ? t.sure : t.restart}</button>
          )}
          {best && <p className={styles.best}>{t.best}<span><Sign name="heart" />{best.hearts}</span><span><Sign name="coin" />{best.coins}</span><span><Sign name="clock" />{clock(best.seconds)}</span></p>}
        </div>
      </section>

      {playback && playback.pending.length > 0 && (
        <Throw key={`${state.turns}:${playback.index}:${playback.pending.length}`} event={playback.pending[0]} t={t} onDone={thrown} />
      )}

      {panel && (
        <div className={styles.veil} onClick={closePanel}>
          <section className={`${styles.slip} ${styles.help}`} role="dialog" aria-modal="true" aria-label={panel === 'about' ? t.aboutTitle : t.help} onClick={event => event.stopPropagation()}>
            {panel === 'about' ? (
              <>
                <h2>{t.aboutTitle}</h2>
                {t.about.map(line => <p key={line}>{line}</p>)}
                <p className={styles.credit}>{t.credit}</p>
                <button type="button" className={styles.ink} onClick={closePanel}>{t.play}</button>
              </>
            ) : (
              <>
                <h2>{t.howTitle}</h2>
                <ol>{t.how.map(line => <li key={line}>{line}</li>)}</ol>
                <p>{t.noCheat}</p>
                <button type="button" className={styles.ink} onClick={closePanel}>{t.close}</button>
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
  const found = useSheet();

  useTheme('peon', '#ffffff');
  useEffect(() => { document.title = pageTitle(t.title); }, [t]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <a href="#/" className={shell.back}><Icon name="back" size={18} />{t.home}</a>
        <div className={shell.switch} role="group" aria-label={all.language}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
        </div>
      </nav>
      <main className={styles.main}>
        {found.is === 'ready' && <Game key={found.level.id} level={found.level} />}
        {(found.is === 'none' || found.is === 'over') && <p className={styles.empty}>{found.is === 'over' ? t.expired : t.noSheets}</p>}
      </main>
    </div>
  );
}
