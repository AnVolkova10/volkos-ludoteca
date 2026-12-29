import { useEffect, useReducer, useRef, useState } from 'react';
import '@fontsource-variable/grenze-gotisch/wght.css';
import { useTheme } from '@/app/theme';
import { Confetti, useWinBurst } from '@/components/Confetti';
import { Icon } from '@/components/Icon';
import { Sure } from '@/components/Sure';
import { pageTitle } from '@/domain/format';
import { afterDeath, hasWon, isCounter, newCounter, startedOver, strengthOf, withGear, withLevel, withOtherGender, type Counter } from '@/domain/levels';
import { useT } from '@/i18n';
import { levelsEn, type LevelsDictionary } from '@/i18n/levels.en';
import { levelsEs } from '@/i18n/levels.es';
import { usePrefs } from '@/store/usePrefs';
import styles from './Levels.module.css';

// MUNCHKIN's counter (#/anotador/munchkin): a player's level, the bonus of their gear and the two added up, which is
// the strength they fight with. Made to lie on the table, on its side: the strength takes half the screen, to be read
// from across the table, and the two figures the player changes sit beside it. It keeps count on this device and
// asks the backend nothing. The rules of the counting are in src/domain/levels.ts.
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
type Touch = { is: 'level' | 'gear'; by: number } | { is: 'gender' | 'die' | 'undo' | 'settle' | 'restart' };

function touched(kept: Kept, touch: Touch): Kept {
  const { counter, beforeDeath } = kept;
  // Any change but the ones about dying means the death was meant: it can no longer be taken back.
  if (touch.is === 'level') return { counter: withLevel(counter, touch.by), beforeDeath: null };
  if (touch.is === 'gear') return { counter: withGear(counter, touch.by), beforeDeath: null };
  if (touch.is === 'gender') return { counter: withOtherGender(counter), beforeDeath: null };
  if (touch.is === 'restart') return { counter: startedOver(counter), beforeDeath: null };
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
  const [menuOpen, setMenuOpen] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    if (!menuOpen) return undefined;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const strength = strengthOf(counter);
  const won = hasWon(counter);
  const burst = useWinBurst(won);
  const full = newCounter();

  return (
    <main className={styles.page} data-gender={counter.gender} data-won={won}>
      <Confetti burst={burst} colours={CONFETTI} />
      <section className={styles.force} aria-label={t.strengthIs(strength, counter.level, counter.gear)}>
        <div className={styles.corner}>
          <button type="button" className={styles.pill} aria-label={t.genderIs(t.gender[counter.gender])} onClick={() => touch({ is: 'gender' })}>
            <span className={styles.dot} aria-hidden="true" />{t.gender[counter.gender]}
          </button>
          {/* Dying, taking it back and, once the game is won, starting another share one place: nothing beside it moves. */}
          {won
            ? <button type="button" className={styles.pill} data-undo="true" onClick={() => touch({ is: 'restart' })}>{t.newGame}</button>
            : beforeDeath
              ? <button type="button" className={styles.pill} data-undo="true" onClick={() => touch({ is: 'undo' })}>{t.undo}</button>
              : <button type="button" className={styles.pill} title={t.diedHelp} disabled={counter.gear === 0} onClick={() => touch({ is: 'die' })}><Skull />{t.died}</button>}
        </div>
        <output className={styles.total} data-digits={String(strength).length} aria-hidden="true"><b key={strength}>{strength}</b></output>
        <h1 className={styles.forceTag}>{t.strength}</h1>
        {won && <p className={styles.stamp} role="status">{t.won}</p>}
        <button type="button" className={styles.more} aria-label={t.more} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></g></svg>
        </button>
      </section>

      <Figure kind="level" label={t.level} value={counter.level} lessLabel={t.levelDown} moreLabel={t.levelUp} canLess={withLevel(counter, -1).level !== counter.level} canMore={withLevel(counter, 1).level !== counter.level} onChange={by => touch({ is: 'level', by })} />
      <Figure kind="gear" label={t.gear} value={counter.gear} lessLabel={t.gearDown} moreLabel={t.gearUp} canLess={withGear(counter, -1).gear !== counter.gear} canMore={withGear(counter, 1).gear !== counter.gear} onChange={by => touch({ is: 'gear', by })} />

      {menuOpen && (
        <div className={styles.veil} onClick={() => setMenuOpen(false)}>
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
            <header className={styles.sheetHead}>
              <h2>{title}</h2>
              <button ref={closeButton} type="button" className={styles.close} aria-label={t.close} onClick={() => setMenuOpen(false)}><Icon name="close" size={20} /></button>
            </header>
            <ul className={styles.how}>
              {t.how.map(line => <li key={line}>{line}</li>)}
              {/* Said only when it is true: the browser keeps the screen on just on a secure address. */}
              {awake && <li>{t.screenStaysOn}</li>}
            </ul>
            <div className={styles.sheetFoot}>
              <Sure className={styles.pill} disabled={counter.level === full.level && counter.gear === full.gear} onSure={() => { touch({ is: 'restart' }); setMenuOpen(false); }}>{t.newGame}</Sure>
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
