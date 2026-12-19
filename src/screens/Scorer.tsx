import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { useTheme } from '@/app/theme';
import { Icon } from '@/components/Icon';
import { Sky } from '@/components/Sky';
import { Sure } from '@/components/Sure';
import { pageTitle } from '@/domain/format';
import { FLIP7_NUMBERS, FLIP7_PLUS, emptyHand, emptySheet, flip7Points, isOver, isSheet, leaders, toggleNumber, totals, type Flip7Hand, type ScoredGame, type Sheet } from '@/domain/score';
import { useT } from '@/i18n';
import { usePrefs } from '@/store/usePrefs';
import shell from './Bleff.module.css';
import styles from './Scorer.module.css';

// The scorekeeper of a game (#/anotador/flip7): one phone keeps the points, round by round, and remembers them on
// the device. Nothing goes to the backend. The rules of the counting are in src/domain/score.ts.

// The colour of each FLIP 7 number, as on Ángela's cards (her photos of 19/12): whoever scores finds a card by its
// colour before reading its number. The modifiers are all orange.
const FLIP7_TONES = ['#e2406c', '#b39a88', '#c2cf2c', '#e23b55', '#2bb3ac', '#41ad43', '#a9347f', '#e0675c', '#98c94f', '#f08a2c', '#e53a34', '#6e93dc', '#8f6c57'];
const FLIP7_MODIFIER_TONE = '#f08a1e';
const tone = (colour: string) => ({ '--tone': colour }) as CSSProperties;

const keyOf = (game: ScoredGame) => `volkoteca:score:${game.key}`;

function readSheet(game: ScoredGame): Sheet {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(keyOf(game)) ?? 'null');
    if (isSheet(kept)) return kept;
  } catch { /* nothing kept, or not a sheet: a new one */ }
  return emptySheet(game.target);
}

/** One player's FLIP 7 round: the cards on the table in front of them, touched one by one. */
function Flip7Entry({ hand, onChange }: { hand: Flip7Hand; onChange: (hand: Flip7Hand) => void }) {
  const t = useT().score;
  return (
    <div className={styles.hand} data-bust={hand.bust}>
      <p className={shell.label}>{t.numbers}</p>
      <div className={styles.cards}>
        {FLIP7_NUMBERS.map(card => (
          <button key={card} type="button" className={styles.cardButton} style={tone(FLIP7_TONES[card])} aria-pressed={hand.numbers.includes(card)} disabled={hand.bust || (hand.numbers.length >= 7 && !hand.numbers.includes(card))} onClick={() => onChange(toggleNumber(hand, card))}>{card}</button>
        ))}
      </div>
      <p className={shell.label}>{t.modifiers}</p>
      <div className={styles.cards}>
        {FLIP7_PLUS.map(card => (
          <button key={card} type="button" className={styles.cardButton} data-kind="plus" style={tone(FLIP7_MODIFIER_TONE)} aria-pressed={hand.plus.includes(card)} disabled={hand.bust} onClick={() => onChange({ ...hand, plus: hand.plus.includes(card) ? hand.plus.filter(other => other !== card) : [...hand.plus, card] })}>+{card}</button>
        ))}
        <button type="button" className={styles.cardButton} data-kind="plus" style={tone(FLIP7_MODIFIER_TONE)} aria-pressed={hand.double} disabled={hand.bust} onClick={() => onChange({ ...hand, double: !hand.double })}>×2</button>
      </div>
      <button type="button" className={styles.bust} aria-pressed={hand.bust} onClick={() => onChange({ ...hand, bust: !hand.bust })}>{t.bust}</button>
    </div>
  );
}

export default function Scorer({ game }: { game: ScoredGame }) {
  const all = useT();
  const t = all.score;
  const { lang, setLang } = usePrefs();
  const [sheet, setSheet] = useState(() => readSheet(game));
  const [name, setName] = useState('');
  // The round being scored: null when none; for FLIP 7 a hand per player and whose turn it is, else what was typed.
  const [hands, setHands] = useState<Flip7Hand[] | null>(null);
  const [typed, setTyped] = useState<string[] | null>(null);
  const [seat, setSeat] = useState(0);

  useEffect(() => { document.title = pageTitle(t.pageTitle(game.title)); }, [t, game.title]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // FLIP 7 wears its colours; a game without a theme of its own keeps the app's night sky.
  const themed = game.key === 'flip7';
  useTheme(themed ? 'flip7' : null, '#0f9c99');
  const keep = (next: Sheet) => {
    setSheet(next);
    try { localStorage.setItem(keyOf(game), JSON.stringify(next)); } catch { /* storage unavailable: it lasts while the page is open */ }
  };

  const points = totals(sheet);
  const ahead = leaders(sheet);
  const over = isOver(sheet);
  const started = sheet.rounds.length > 0;
  const scoring = hands !== null || typed !== null;
  const last = sheet.rounds.at(-1);

  const addPlayer = (event: FormEvent) => {
    event.preventDefault();
    const clean = name.replace(/\s+/g, ' ').trim().slice(0, 24);
    if (!clean || sheet.players.length >= 18 || sheet.players.some(other => other.toLowerCase() === clean.toLowerCase())) return;
    keep({ ...sheet, players: [...sheet.players, clean] });
    setName('');
  };
  const open = () => {
    setSeat(0);
    if (game.entry === 'flip7') setHands(sheet.players.map(() => emptyHand()));
    else setTyped(sheet.players.map(() => ''));
  };
  const close = () => { setHands(null); setTyped(null); };
  const save = (round: number[]) => { keep({ ...sheet, rounds: [...sheet.rounds, round] }); close(); };
  const numberOf = (text: string) => { const value = Number(text.replace(',', '.')); return text.trim() !== '' && Number.isFinite(value) ? Math.round(value) : 0; };

  return (
    <div className={shell.page}>
      {!themed && <Sky />}
      <nav className={shell.nav}>
        <a href="#/" className={shell.back}><Icon name="back" size={18} />{t.home}</a>
        <div className={shell.switch} role="group" aria-label={all.language}>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">EN</button>
          <button type="button" aria-pressed={lang === 'es'} onClick={() => setLang('es')} lang="es">ES</button>
        </div>
      </nav>
      <main className={shell.main}>
        <header className={styles.head}>
          <h1>{game.title}</h1>
          <p>{t.title}{started && ` · ${t.round(sheet.rounds.length + (scoring ? 1 : 0))}`}</p>
        </header>

        {over && !scoring && (
          <p className={styles.winner} role="status">
            {ahead.length === 1 ? t.wins(sheet.players[ahead[0]], points[ahead[0]]) : t.tie(ahead.map(index => sheet.players[index]).join(', '), points[ahead[0]])}
          </p>
        )}

        {/* The round being scored. FLIP 7 goes player by player; any other game, everyone on one screen. */}
        {hands && (
          <section className={`${shell.card} surface`}>
            <div className={styles.turn}>
              <h2>{sheet.players[seat]}</h2>
              <p>{t.of(seat + 1, sheet.players.length)}</p>
            </div>
            <Flip7Entry hand={hands[seat]} onChange={hand => setHands(hands.map((other, index) => (index === seat ? hand : other)))} />
            <p className={styles.sum} aria-live="polite">
              <b>{flip7Points(hands[seat])}</b>
              {!hands[seat].bust && hands[seat].numbers.length === 7 && <span>{t.flip7}</span>}
            </p>
            <div className={styles.steps}>
              <button type="button" className={shell.secondary} onClick={() => (seat === 0 ? close() : setSeat(seat - 1))}>{seat === 0 ? t.cancel : t.back}</button>
              {seat < sheet.players.length - 1
                ? <button type="button" className={shell.primary} onClick={() => setSeat(seat + 1)}>{t.next}</button>
                : <button type="button" className={shell.primary} onClick={() => save(hands.map(flip7Points))}>{t.save}</button>}
            </div>
          </section>
        )}
        {typed && (
          <form className={`${shell.card} surface`} onSubmit={event => { event.preventDefault(); save(typed.map(numberOf)); }}>
            <h2 className={shell.turn}>{t.round(sheet.rounds.length + 1)}</h2>
            {sheet.players.map((player, index) => (
              <div key={player} className={styles.typedRow}>
                <label htmlFor={`score-${index}`}>{player}</label>
                <button type="button" className={styles.sign} aria-pressed={typed[index].startsWith('-')} aria-label={t.minus} onClick={() => setTyped(typed.map((text, other) => (other !== index ? text : text.startsWith('-') ? text.slice(1) : `-${text}`)))}>±</button>
                <input id={`score-${index}`} type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={typed[index]} onChange={event => setTyped(typed.map((text, other) => (other === index ? event.target.value.replace(/[^\d-]/g, '').replace(/(?!^)-/g, '').slice(0, 6) : text)))} />
              </div>
            ))}
            <div className={styles.steps}>
              <button type="button" className={shell.secondary} onClick={close}>{t.cancel}</button>
              <button type="submit" className={shell.primary}>{t.save}</button>
            </div>
          </form>
        )}

        {/* Before the first round: who plays and, when the game does not say, to how many points. */}
        {!started && !scoring && (
          <section className={`${shell.card} surface`}>
            <p className={shell.small}>{t.onThisDevice}</p>
            {sheet.players.length > 0 && (
              <ul className={styles.setup}>
                {sheet.players.map(player => (
                  <li key={player}>
                    <span>{player}</span>
                    <button type="button" onClick={() => keep({ ...sheet, players: sheet.players.filter(other => other !== player) })} aria-label={t.remove(player)}><Icon name="close" size={16} /></button>
                  </li>
                ))}
              </ul>
            )}
            <form className={styles.adder} onSubmit={addPlayer}>
              <label className="visually-hidden" htmlFor="score-name">{t.name}</label>
              <input id="score-name" type="text" value={name} maxLength={24} placeholder={t.name} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" onChange={event => setName(event.target.value)} />
              <button type="submit" className={shell.secondary} disabled={name.trim() === ''}>{t.add}</button>
            </form>
            {game.target === null && (
              <div className={shell.field}>
                <label htmlFor="score-target">{t.playTo}</label>
                <input id="score-target" type="text" inputMode="numeric" autoComplete="off" value={sheet.target ?? ''} onChange={event => { const digits = event.target.value.replace(/\D/g, '').slice(0, 5); keep({ ...sheet, target: digits === '' ? null : Number(digits) }); }} />
                <small>{t.playToHelp}</small>
              </div>
            )}
            {sheet.players.length < 2 && <p className={shell.small}>{t.needTwo}</p>}
          </section>
        )}

        {/* The points, always in sight: the total, what the last round gave and how far the end is. */}
        {started && !scoring && (
          <section className={styles.board}>
            <ul>
              {sheet.players.map((player, index) => (
                <li key={player} className="surface" data-ahead={ahead.includes(index)}>
                  <span className={styles.player}>{player}{last && <i>{last[index] >= 0 ? `+${last[index]}` : last[index]}</i>}</span>
                  {sheet.target !== null && !over && <small>{t.toGo(Math.max(0, sheet.target - points[index]))}</small>}
                  <b>{points[index]}</b>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!scoring && sheet.players.length >= 2 && !over && <button type="button" className={shell.primary} onClick={open}>{t.scoreRound(sheet.rounds.length + 1)}</button>}

        {started && !scoring && (
          <>
            <details className={styles.rounds}>
              <summary>{t.rounds}</summary>
              <div className={styles.table}>
                <table>
                  <thead><tr><th />{sheet.players.map(player => <th key={player} scope="col">{player}</th>)}</tr></thead>
                  <tbody>
                    {sheet.rounds.map((round, index) => <tr key={index}><th scope="row">{index + 1}</th>{round.map((value, column) => <td key={column}>{value}</td>)}</tr>)}
                    <tr data-total="true"><th scope="row">{t.total}</th>{points.map((value, column) => <td key={column}>{value}</td>)}</tr>
                  </tbody>
                </table>
              </div>
            </details>
            <div className={shell.exits}>
              <Sure className={shell.quiet} onSure={() => keep({ ...sheet, rounds: sheet.rounds.slice(0, -1) })}>{t.undo}</Sure>
              <Sure className={shell.quiet} onSure={() => keep({ ...sheet, rounds: [] })}>{t.newGame}</Sure>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
