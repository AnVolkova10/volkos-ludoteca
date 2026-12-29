import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import '@fontsource-variable/grenze-gotisch/wght.css';
import { useTheme } from '@/app/theme';
import { Confetti, useWinBurst } from '@/components/Confetti';
import { Icon } from '@/components/Icon';
import { Sure } from '@/components/Sure';
import { pageTitle } from '@/domain/format';
import { LEVEL_RULES, afterDeath, hasWon, isCounter, newCounter, startedOver, strengthOf, withGear, withLevel, withOtherGender, type Counter } from '@/domain/levels';
import { useT } from '@/i18n';
import { levelsEn, type LevelsDictionary } from '@/i18n/levels.en';
import { levelsEs } from '@/i18n/levels.es';
import { lookWait, sameNumbers, stir, useTable } from '@/levels/table';
import { usePrefs } from '@/store/usePrefs';
import styles from './Levels.module.css';

// MUNCHKIN's counter (#/anotador/munchkin): a player's level, the bonus of their gear and the two added up, which is
// the strength they fight with. Made to lie on the table, on its side: the strength takes half the screen, to be read
// from across the table, and the two figures the player changes sit beside it. It keeps count on this device, and
// works alone, with no backend. The rules of the counting are in src/domain/levels.ts.
//
// With others, each on their phone, there is a table (src/levels/table.ts): a strip at the bottom shows everyone
// else's strength and what it would add up to with one's own; touching a player takes their help, and adds it.
//
// It looks like the tokens it replaces: the level in the colour of the player's token (red or blue, their gender),
// the gear in gold, on the parchment and black ink of a dungeon map. It carries the game's name, as every scorekeeper
// here does, and none of its art, cards or rules text.

const TEXT: Record<'en' | 'es', LevelsDictionary> = { en: levelsEn, es: levelsEs };
const KEPT_KEY = 'volkoteca:score:munchkin';
/** How long a death can be taken back: long enough to notice a stray touch. */
const UNDO_MS = 10_000;
const BAR_COLOUR = '#efe2c4';
// The confetti of a win: the colours of the tokens.
const CONFETTI = ['#b8281f', '#2a57a8', '#e2aa1f', '#1e1711', '#fbf5e6'];

function kept(): Counter {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEPT_KEY) ?? 'null');
    if (isCounter(value)) return value;
  } catch { /* nothing kept, or not a counter: a new one */ }
  return newCounter();
}

// What is on the counter, and the counter as it was before dying while that can still be taken back. Every touch is
// worked out from what is there at that moment, not from what was last drawn: two touches in a row both count.
interface Kept { counter: Counter; beforeDeath: Counter | null }
type Touch = { is: 'level' | 'gear'; by: number } | { is: 'gender' | 'die' | 'undo' | 'settle' | 'restart' } | { is: 'take'; counter: Counter };

function touched(kept: Kept, touch: Touch): Kept {
  const { counter, beforeDeath } = kept;
  // Any change but the ones about dying means the death was meant: it can no longer be taken back.
  if (touch.is === 'level') return { counter: withLevel(counter, touch.by), beforeDeath: null };
  if (touch.is === 'gear') return { counter: withGear(counter, touch.by), beforeDeath: null };
  if (touch.is === 'gender') return { counter: withOtherGender(counter), beforeDeath: null };
  if (touch.is === 'restart') return { counter: startedOver(counter), beforeDeath: null };
  // The table started a new game: these are the numbers, whatever was here.
  if (touch.is === 'take') return { counter: touch.counter, beforeDeath: null };
  if (touch.is === 'die') return { counter: afterDeath(counter), beforeDeath: counter };
  if (touch.is === 'undo') return beforeDeath ? { counter: beforeDeath, beforeDeath: null } : kept;
  return beforeDeath ? { counter, beforeDeath: null } : kept;
}

/**
 * Keeps the screen on while the counter is in view: a phone lying on the table is not being touched. Says whether
 * the browser granted it: it does so only on a secure address, and not always.
 */
function useAwake(): boolean {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let left = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (left) { void lock.release(); return; }
        setAwake(true);
        lock.addEventListener('release', () => { if (!left) setAwake(false); });
      } catch { /* not allowed (a low battery, an old browser): the phone dims as it always does */ }
    };
    void ask();
    // The lock is lost whenever the page is hidden: it is asked for again on coming back.
    document.addEventListener('visibilitychange', ask);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release().catch(() => undefined);
    };
  }, []);
  return awake;
}

/** A skull of our own, for the button of dying. */
function Skull() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M4.500 11.500a7.500 7.500 0 1 1 15 0c0 2.600-1.200 4.300-2.700 5.400V20h-9.600v-3.100c-1.500-1.100-2.700-2.800-2.700-5.400Z" />
      <path d="M10 20v-2.200M14 20v-2.200" />
      <circle cx="9" cy="11.500" r="1.400" fill="currentColor" stroke="none" />
      <circle cx="15" cy="11.500" r="1.400" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** A figure that is changed with two buttons: the level, or the gear. */
function Figure({ kind, label, value, lessLabel, moreLabel, canLess, canMore, onChange }: { kind: 'level' | 'gear'; label: string; value: number; lessLabel: string; moreLabel: string; canLess: boolean; canMore: boolean; onChange: (by: number) => void }) {
  return (
    <section className={styles.figure} data-kind={kind} aria-label={`${label}: ${value}`}>
      <h2 className={styles.tag}>{label}</h2>
      {/* The key makes the figure land again each time it changes; the box around it does not move. */}
      <output className={styles.value} data-digits={String(value).length}><b key={value}>{value}</b></output>
      {/* One over the other at the side, where the thumb is: more on top, less below. */}
      <div className={styles.steps}>
        <button type="button" className={styles.step} data-more="true" aria-label={moreLabel} disabled={!canMore} onClick={() => onChange(1)}>+</button>
        <button type="button" className={styles.step} aria-label={lessLabel} disabled={!canLess} onClick={() => onChange(-1)}>−</button>
      </div>
    </section>
  );
}

export default function Levels() {
  const all = useT();
  const { lang, setLang } = usePrefs();
  const t = TEXT[lang];
  const [{ counter, beforeDeath }, touch] = useReducer(touched, null, (): Kept => ({ counter: kept(), beforeDeath: null }));
  // What is open over the counter: the menu, or the few words it takes to sit at the table.
  const [panel, setPanel] = useState<'menu' | 'sit' | null>(null);
  const [nameTyped, setNameTyped] = useState('');
  // Who is helping in this fight: known to this phone only, and forgotten when they leave the table.
  const [helper, setHelper] = useState('');
  const closeButton = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  const available = useTable(state => state.available);
  const view = useTable(state => state.view);
  const session = useTable(state => state.session);
  const startOver = useTable(state => state.startOver);
  const sending = useTable(state => state.sending);
  const problem = useTable(state => state.problem);
  const keptName = useTable(state => state.name);
  const seated = session !== null && view !== null && view.me !== '';
  // Seated: everyone but this phone's player. Not seated: everyone, to say who is playing.
  const others = view ? view.players.filter(seat => seat.id !== view.me) : [];
  const myName = seated ? view.players.find(seat => seat.id === view.me)?.name ?? '' : '';

  const title = all.score.pageTitle(t.game);
  useEffect(() => { document.title = pageTitle(title); }, [title]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useTheme('munchkin', BAR_COLOUR);
  const awake = useAwake();

  // Whatever the counter says is kept on the device, so the page can be closed and opened again.
  useEffect(() => {
    try { localStorage.setItem(KEPT_KEY, JSON.stringify(counter)); } catch { /* storage unavailable: it lasts while the page is open */ }
  }, [counter]);

  useEffect(() => {
    if (!beforeDeath) return undefined;
    const timer = window.setTimeout(() => touch({ is: 'settle' }), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [beforeDeath]);

  // The table is asked once on opening, to say whether there is one and who plays. Seated, it is asked again and
  // again while the page is in view, slower when nothing moves, and not at all after an hour until a touch.
  useEffect(() => {
    let timer = 0;
    let asking = false;
    let left = false;
    const ask = async () => {
      asking = true;
      if (document.visibilityState === 'visible') await useTable.getState().look();
      asking = false;
      if (left) return;
      const wait = useTable.getState().session ? lookWait() : null;
      if (wait !== null) timer = window.setTimeout(() => { void ask(); }, wait);
    };
    const wake = () => {
      stir();
      if (asking || document.visibilityState !== 'visible') return;
      window.clearTimeout(timer);
      void ask();
    };
    void ask();
    document.addEventListener('visibilitychange', wake);
    return () => {
      left = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [seated]);

  // Someone started a new game for the whole table: this phone takes the numbers of the start, once.
  useEffect(() => {
    if (!startOver) return;
    touch({ is: 'take', counter: startOver });
    setHelper('');
    useTable.getState().startedOver();
  }, [startOver]);

  // What this phone counts is what the table should show for it: whenever the two differ, the numbers are sent.
  useEffect(() => {
    if (!seated || startOver) return;
    const mine = view.players.find(seat => seat.id === view.me);
    if (mine && !sameNumbers(mine, counter)) useTable.getState().tell(counter);
  }, [counter, view, seated, startOver]);

  useEffect(() => {
    if (!panel) return undefined;
    if (panel === 'sit') nameInput.current?.focus(); else closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setPanel(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel]);

  const change = (what: Touch) => { stir(); touch(what); };
  const openSit = () => {
    setNameTyped(keptName);
    useTable.getState().dismiss();
    // Who is at the table may have changed since the page was opened.
    void useTable.getState().look();
    setPanel('sit');
  };
  const sit = async (event: FormEvent) => {
    event.preventDefault();
    const name = nameTyped.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (!name) return;
    if (await useTable.getState().sit(name, counter)) setPanel(null);
  };
  // A new game: for the whole table when seated at one, and the backend says when; alone, right here.
  const newGame = () => { if (seated) void useTable.getState().act('restart'); else change({ is: 'restart' }); };

  const mine = strengthOf(counter);
  const helping = seated ? others.find(seat => seat.id === helper) : undefined;
  const lent = helping ? helping.level + helping.gear : 0;
  const strength = mine + lent;
  const won = hasWon(counter);
  // Someone else at the table reached the last level: the game is over for everyone.
  const winner = seated ? others.find(seat => seat.level >= LEVEL_RULES.winLevel) : undefined;
  const over = won || winner !== undefined;
  const burst = useWinBurst(over);
  const full = newCounter();
  const names = others.map(seat => seat.name).join(', ');
  const typed = nameTyped.replace(/\s+/g, ' ').trim().toLowerCase();
  const sameName = !seated && typed !== '' ? others.find(seat => seat.name.toLowerCase() === typed) : undefined;

  return (
    <main className={styles.page} data-gender={counter.gender} data-won={over}>
      <Confetti burst={burst} colours={CONFETTI} />
      <div className={styles.board}>
        <section className={styles.force} aria-label={t.strengthIs(strength, counter.level, counter.gear)}>
          <div className={styles.corner}>
            <button type="button" className={styles.pill} aria-label={t.genderIs(t.gender[counter.gender])} onClick={() => change({ is: 'gender' })}>
              <span className={styles.dot} aria-hidden="true" /><span className={styles.who}>{myName || t.gender[counter.gender]}</span>
            </button>
            {/* Dying, taking it back and, once the game is won, starting another share one place: nothing beside it moves. */}
            {over
              ? <button type="button" className={styles.pill} data-undo="true" disabled={sending === 'restart'} onClick={newGame}>{t.newGame}</button>
              : beforeDeath
                ? <button type="button" className={styles.pill} data-undo="true" onClick={() => change({ is: 'undo' })}>{t.undo}</button>
                : <button type="button" className={styles.pill} title={t.diedHelp} disabled={counter.gear === 0} onClick={() => change({ is: 'die' })}><Skull />{t.died}</button>}
          </div>
          <output className={styles.total} data-digits={String(strength).length} aria-hidden="true"><b key={strength}>{strength}</b></output>
          {/* With help, the label says whose and how much of the strength is one's own. */}
          <h1 className={styles.forceTag}>{helping ? <>{t.withHelp(helping.name)} <b>{mine} + {lent}</b></> : t.strength}</h1>
          {over && <p className={styles.stamp} role="status">{won ? t.won : t.wonBy(winner?.name ?? '')}</p>}
          <button type="button" className={styles.more} aria-label={t.more} aria-haspopup="dialog" onClick={() => setPanel('menu')}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></g></svg>
          </button>
        </section>

        <Figure kind="level" label={t.level} value={counter.level} lessLabel={t.levelDown} moreLabel={t.levelUp} canLess={withLevel(counter, -1).level !== counter.level} canMore={withLevel(counter, 1).level !== counter.level} onChange={by => change({ is: 'level', by })} />
        <Figure kind="gear" label={t.gear} value={counter.gear} lessLabel={t.gearDown} moreLabel={t.gearUp} canLess={withGear(counter, -1).gear !== counter.gear} canMore={withGear(counter, 1).gear !== counter.gear} onChange={by => change({ is: 'gear', by })} />
      </div>

      {/* The table. It is there only when the backend has one: with an older backend the counter is as it was, alone. */}
      {available && (
        <footer className={styles.strip} aria-label={t.atTable}>
          {seated ? (
            others.length === 0
              ? <p className={styles.stripNote}>{t.waiting}</p>
              : others.map(seat => {
                const theirs = seat.level + seat.gear;
                const on = seat.id === helper;
                return (
                  <button key={seat.id} type="button" className={styles.seat} data-gender={seat.gender} aria-pressed={on} aria-label={on ? t.helps(seat.name) : t.askHelp(seat.name, mine + theirs)} onClick={() => { stir(); setHelper(on ? '' : seat.id); }}>
                    <span className={styles.seatDot} aria-hidden="true" /><span className={styles.seatName}>{seat.name}</span><b>{theirs}</b>
                    <small>{on ? t.helping : <>{t.together} <b>{mine + theirs}</b></>}</small>
                  </button>
                );
              })
          ) : (
            <>
              <button type="button" className={styles.sit} onClick={openSit}>{t.joinTable}</button>
              <p className={styles.stripNote}>{others.length > 0 ? t.playing(names) : t.tableEmpty}</p>
            </>
          )}
        </footer>
      )}

      {panel === 'sit' && (
        <div className={styles.veil} onClick={() => setPanel(null)}>
          <form className={styles.sheet} role="dialog" aria-modal="true" aria-label={t.joinTable} onClick={event => event.stopPropagation()} onSubmit={event => { void sit(event); }}>
            <header className={styles.sheetHead}>
              <h2>{t.joinTable}</h2>
              <button type="button" className={styles.close} aria-label={t.close} onClick={() => setPanel(null)}><Icon name="close" size={20} /></button>
            </header>
            <p className={styles.said}>{others.length > 0 ? `${t.playing(names)} ${t.gameOn}` : t.tableEmpty}</p>
            <label className={styles.field}>
              <span>{t.yourName}</span>
              <input ref={nameInput} type="text" value={nameTyped} maxLength={24} autoComplete="nickname" autoCapitalize="words" enterKeyHint="go" onChange={event => setNameTyped(event.target.value)} />
            </label>
            {/* A name that is already seated: said before sitting, so nobody takes a friend's seat without knowing. */}
            {sameName && <p className={styles.said} role="status">{t.yourSeat(sameName.name)}</p>}
            {problem && <p className={styles.problem} role="alert">{t.problems[problem] ?? t.problems.other}</p>}
            <div className={styles.sheetFoot}>
              <button type="submit" className={styles.pill} data-undo="true" disabled={nameTyped.trim() === '' || sending === 'sit'}>{t.sit}</button>
            </div>
          </form>
        </div>
      )}

      {panel === 'menu' && (
        <div className={styles.veil} onClick={() => setPanel(null)}>
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
            <header className={styles.sheetHead}>
              <h2>{title}</h2>
              <button ref={closeButton} type="button" className={styles.close} aria-label={t.close} onClick={() => setPanel(null)}><Icon name="close" size={20} /></button>
            </header>
            <ul className={styles.how}>
              {t.how.map(line => <li key={line}>{line}</li>)}
              {available && <li>{t.howTable}</li>}
              {/* Said only when it is true: the browser keeps the screen on just on a secure address. */}
              {awake && <li>{t.screenStaysOn}</li>}
            </ul>
            {seated && (
              <div className={styles.sheetFoot} role="group" aria-label={t.atTable}>
                {others.map(seat => <Sure key={seat.id} className={styles.pill} disabled={sending !== ''} onSure={() => { void useTable.getState().act('drop', seat.id); }}>{t.takeOut(seat.name)}</Sure>)}
                <Sure className={styles.pill} disabled={sending !== ''} onSure={() => { void useTable.getState().act('leave'); setPanel(null); }}>{t.leave}</Sure>
              </div>
            )}
            <div className={styles.sheetFoot}>
              <Sure className={styles.pill} disabled={seated ? sending !== '' : counter.level === full.level && counter.gear === full.gear} onSure={() => { newGame(); setPanel(null); }}>{seated ? t.newGameForAll : t.newGame}</Sure>
              <div className={styles.langs} role="group" aria-label={all.language}>
                <button type="button" className={styles.pill} aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
                <button type="button" className={styles.pill} aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
              </div>
              <a href="#/" className={styles.pill}><Icon name="back" size={16} />{t.home}</a>
            </div>
            <p className={styles.notice}>{t.notice}</p>
          </div>
        </div>
      )}
    </main>
  );
}
