import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { useTheme } from '@/app/theme';
import { Confetti, useWinBurst } from '@/components/Confetti';
import { Icon } from '@/components/Icon';
import { Sky } from '@/components/Sky';
import { Sure } from '@/components/Sure';
import { pageTitle } from '@/domain/format';
import { FLIP7_NUMBERS, FLIP7_PLUS, TORITO_ANIMALS, closersOf, closes, emptyHand, emptySheet, flip7Points, isOver, isSheet, leaders, scarecrowsOf, scares, toggleNumber, toritoAnimal, toritoHolder, toritoRound, totals, withRound, withoutLastRound, type Flip7Hand, type ScoredGame, type Sheet } from '@/domain/score';
import { useT } from '@/i18n';
import { nonce, stored, store } from '@/live/kept';
import { usePrefs } from '@/store/usePrefs';
import { SendToTournament } from '@/tournament/SendToTournament';
import shell from './Bleff.module.css';
import styles from './Scorer.module.css';

// The scorekeeper of a game (#/anotador/flip7): one phone keeps the points, round by round, and remembers them on
// the device. Nothing goes to the backend. The rules of the counting are in src/domain/score.ts.

// The colour of each FLIP 7 number, as on Ángela's cards (her photos of 19/12): whoever scores finds a card by its
// colour before reading its number. The modifiers are all orange.
const FLIP7_TONES = ['#e2406c', '#b39a88', '#c2cf2c', '#e23b55', '#2bb3ac', '#41ad43', '#a9347f', '#e0675c', '#98c94f', '#f08a2c', '#e53a34', '#6e93dc', '#8f6c57'];
const FLIP7_MODIFIER_TONE = '#f08a1e';
const tone = (colour: string) => ({ '--tone': colour }) as CSSProperties;
// TORITO's animals: the colour of each one's cards (Ángela's photos of 22/12) and a pictogram of our own choosing.
// The game's drawings are not copied.
const TORITO_LOOK: Record<string, { colour: string; sign: string }> = {
  bull: { colour: '#ee5f55', sign: '🐂' },
  rabbit: { colour: '#f39a4b', sign: '🐇' },
  pig: { colour: '#efc243', sign: '🐖' },
  sheep: { colour: '#93c94c', sign: '🐑' },
  cat: { colour: '#5da6da', sign: '🐈' },
  mouse: { colour: '#ee8fc1', sign: '🐁' },
};
const BAR_COLOURS: Record<string, string> = { flip7: '#0f9c99', torito: '#211d1c' };
// The confetti of a win wears the game's colours: its cards. A game without colours of its own gets the app's.
const CONFETTI: Record<string, string[]> = { flip7: FLIP7_TONES, torito: Object.values(TORITO_LOOK).map(look => look.colour) };
const APP_CONFETTI = ['#e2c58a', '#f4c62a', '#8fb4ff', '#f08a6a', '#f6f1e4'];

const keyOf = (game: ScoredGame) => `volkoteca:score:${game.key}`;
// The number of the game being scored on this device: the same one from its first round until a new game starts.
// It tells the tournament that a game added twice is one game.
const gameNumberKey = (game: ScoredGame) => `${keyOf(game)}:game`;
function gameNumber(game: ScoredGame): string {
  const kept = stored<string>(gameNumberKey(game));
  if (typeof kept === 'string' && kept !== '') return kept;
  const made = nonce();
  store(gameNumberKey(game), made);
  return made;
}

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
  // The round being scored: null when none. For FLIP 7, a hand per player and whose turn it is. For TORITO, who took
  // the bull, the animal they took it with and, if it is said, who was left with the scarecrow: one step at a time.
  const [hands, setHands] = useState<Flip7Hand[] | null>(null);
  const [torito, setTorito] = useState<{ winner: number | null; points: number | null; scarecrow: number | null } | null>(null);
  const [seat, setSeat] = useState(0);

  useEffect(() => { document.title = pageTitle(t.pageTitle(game.title)); }, [t, game.title]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // Each game wears its colours; one without a theme of its own would keep the app's night sky.
  const themed = game.key in BAR_COLOURS;
  useTheme(themed ? game.key : null, BAR_COLOURS[game.key] ?? '');
  const keep = (next: Sheet) => {
    setSheet(next);
    try { localStorage.setItem(keyOf(game), JSON.stringify(next)); } catch { /* storage unavailable: it lasts while the page is open */ }
  };

  const points = totals(sheet);
  const ahead = leaders(sheet);
  const over = isOver(sheet);
  const burst = useWinBurst(over);
  const started = sheet.rounds.length > 0;
  const scoring = hands !== null || torito !== null;
  const closed = closes(sheet);
  const scared = scares(sheet);
  const whoClosed = closersOf(sheet);
  const whoScared = scarecrowsOf(sheet);
  // Who holds the scarecrow going into the round being scored: if they take the bull, they score nothing.
  const holder = toritoHolder(sheet);
  const last = sheet.rounds.at(-1);
  // A round's name for the tournament: its number and, in TORITO, the animal the bull was taken with.
  const roundName = (index: number, round: number[]) => {
    const winner = game.entry === 'torito' ? whoClosed[index] : null;
    const animal = winner === null ? null : toritoAnimal(round[winner]);
    return winner === null ? t.round(index + 1) : `${t.round(index + 1)} · ${animal ? t.animals[animal.key] : t.hadScarecrow}`;
  };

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
    else setTorito({ winner: null, points: null, scarecrow: null });
  };
  const close = () => { setHands(null); setTorito(null); };
  const save = (round: number[], by: number | null = null, scarecrow: number | null = null) => { keep(withRound(sheet, round, by, scarecrow)); close(); };

  return (
    <div className={shell.page}>
      {!themed && <Sky />}
      <Confetti burst={burst} colours={CONFETTI[game.key] ?? APP_CONFETTI} />
      <nav className={shell.nav}>
        <a href="#/" className={shell.back}><Icon name="back" size={18} />{t.home}</a>
        <div className={themed ? `${shell.switch} surface` : shell.switch} role="group" aria-label={all.language}>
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
        {/* TORITO: only whoever takes the bull scores. Who took it; then the animal; and, if it is said, the scarecrow. */}
        {torito && torito.winner === null && (
          <section className={`${shell.card} surface ${styles.step}`}>
            <p className={styles.stepOf}>{t.round(sheet.rounds.length + 1)}</p>
            <h2 className={styles.ask}>{t.whoWon}</h2>
            <div className={styles.choices}>
              {sheet.players.map((player, index) => (
                // Whoever holds the scarecrow says so on their button: touching it skips the animal, as they score nothing.
                <button key={player} type="button" className={styles.choice} data-scared={index === holder} onClick={() => setTorito({ winner: index, points: index === holder ? 0 : null, scarecrow: null })}>
                  <span>{player}</span>
                  {index === holder && <em><Icon name="scarecrow" size={18} />{t.hasScarecrow}</em>}
                </button>
              ))}
            </div>
            <button type="button" className={shell.secondary} onClick={close}>{t.cancel}</button>
          </section>
        )}
        {torito && torito.winner !== null && torito.points === null && (
          <section className={`${shell.card} surface ${styles.step}`}>
            <p className={styles.stepOf}>{t.round(sheet.rounds.length + 1)} · {sheet.players[torito.winner]}</p>
            <h2 className={styles.ask}>{t.whichAnimal}</h2>
            <div className={styles.tiles}>
              {TORITO_ANIMALS.map(animal => (
                <button key={animal.key} type="button" className={styles.tile} style={tone(TORITO_LOOK[animal.key].colour)} onClick={() => setTorito({ ...torito, points: animal.points })} aria-label={`${t.animals[animal.key]}, ${animal.points}`}>
                  <span aria-hidden="true">{TORITO_LOOK[animal.key].sign}</span>
                  <em>{t.animals[animal.key]}</em>
                  <b>{animal.points}</b>
                </button>
              ))}
            </div>
            <button type="button" className={shell.secondary} onClick={() => setTorito({ ...torito, winner: null })}>{t.back}</button>
          </section>
        )}
        {torito && torito.winner !== null && torito.points !== null && (() => {
          const winner = torito.winner;
          const animal = toritoAnimal(torito.points);
          const look = animal ? TORITO_LOOK[animal.key] : null;
          return (
            <section className={`${shell.card} surface ${styles.step}`}>
              <p className={styles.stepOf}>{t.round(sheet.rounds.length + 1)}</p>
              {animal ? (
                <div className={styles.won} style={look ? tone(look.colour) : undefined}>
                  <span aria-hidden="true">{look?.sign}</span>
                  <p><strong>{sheet.players[winner]}</strong><em>{t.animals[animal.key]}</em></p>
                  <b>+{torito.points}</b>
                </div>
              ) : (
                // They took the bull holding the scarecrow: no animal, no points.
                <div className={styles.won} data-scared="true">
                  <span aria-hidden="true"><Icon name="scarecrow" size={40} /></span>
                  <p><strong>{sheet.players[winner]}</strong><em>{t.hadScarecrow}</em></p>
                  <b>+0</b>
                </div>
              )}
              <div className={styles.scare} role="group" aria-label={t.scarecrowAsk}>
                <p className={shell.label}><Icon name="scarecrow" size={16} /> {t.scarecrowAsk}</p>
                <div className={styles.chips}>
                  <button type="button" className={styles.chip} aria-pressed={torito.scarecrow === null} onClick={() => setTorito({ ...torito, scarecrow: null })}>{t.nobody}</button>
                  {sheet.players.map((player, index) => index !== winner && <button key={player} type="button" className={styles.chip} aria-pressed={torito.scarecrow === index} onClick={() => setTorito({ ...torito, scarecrow: index })}>{player}</button>)}
                </div>
              </div>
              <p className={shell.small}>{t.scarecrowHelp}</p>
              <div className={styles.steps}>
                <button type="button" className={shell.secondary} onClick={() => setTorito({ winner: animal ? winner : null, points: null, scarecrow: null })}>{t.back}</button>
                <button type="button" className={shell.primary} onClick={() => save(toritoRound(sheet.players.length, winner, torito.points ?? 0), winner, torito.scarecrow)}>{t.save}</button>
              </div>
            </section>
          );
        })()}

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
            {game.freeTarget && (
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
                  <span className={styles.player}>
                    {player}
                    {/* What the last round gave. In TORITO only one scores: the rest show nothing, not a zero. */}
                    {last && (game.entry !== 'torito' || last[index] > 0) && <i>{last[index] >= 0 ? `+${last[index]}` : last[index]}</i>}
                    {closed[index] > 0 && <em title={t.redBulls(closed[index])} aria-label={t.redBulls(closed[index])}>🐂 {closed[index]}</em>}
                    {scared[index] > 0 && <em data-kind="scarecrow" title={t.scarecrows(scared[index])} aria-label={t.scarecrows(scared[index])}><Icon name="scarecrow" size={15} /> {scared[index]}</em>}
                    {started && !over && index === holder && <em data-kind="holder">{t.hasScarecrow}</em>}
                  </span>
                  {sheet.target !== null && !over && <small>{t.toGo(Math.max(0, sheet.target - points[index]))}</small>}
                  <b>{points[index]}</b>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!scoring && sheet.players.length >= 2 && !over && <button type="button" className={shell.primary} onClick={open}>{t.scoreRound(sheet.rounds.length + 1)}</button>}

        {/* With the key on this phone and an edition open: this game goes to the tournament without typing it again. */}
        {started && !scoring && (
          <SendToTournament className={over ? shell.primary : shell.secondary} game={() => ({ identity: `${game.key}:${gameNumber(game)}`, source: game.key, gameName: game.title, players: sheet.players, scores: points, rounds: sheet.rounds.map((round, index) => ({ label: roundName(index, round), points: round })) })} />
        )}

        {started && !scoring && (
          <>
            <details className={styles.rounds}>
              <summary>{t.rounds}</summary>
              {game.entry === 'torito' ? (
                <ol className={styles.log}>
                  {sheet.rounds.map((round, index) => {
                    const winner = whoClosed[index];
                    const animal = winner === null ? null : toritoAnimal(round[winner]);
                    return (
                      <li key={index}>
                        <span aria-hidden="true">{animal ? TORITO_LOOK[animal.key].sign : <Icon name="scarecrow" size={22} />}</span>
                        <p>
                          <strong>{winner === null ? '—' : sheet.players[winner]}</strong>
                          <em>{animal ? t.animals[animal.key] : t.hadScarecrow}</em>
                          {whoScared[index] !== null && <small>{t.scarecrowOf(sheet.players[whoScared[index] ?? 0])}</small>}
                        </p>
                        <b>+{winner === null ? 0 : round[winner]}</b>
                      </li>
                    );
                  })}
                </ol>
              ) : (
              <div className={styles.table}>
                <table>
                  <thead><tr><th />{sheet.players.map(player => <th key={player} scope="col">{player}</th>)}</tr></thead>
                  <tbody>
                    {sheet.rounds.map((round, index) => <tr key={index}><th scope="row">{index + 1}</th>{round.map((value, column) => <td key={column}>{value}</td>)}</tr>)}
                    <tr data-total="true"><th scope="row">{t.total}</th>{points.map((value, column) => <td key={column}>{value}</td>)}</tr>
                  </tbody>
                </table>
              </div>
              )}
            </details>
            <div className={shell.exits}>
              <Sure className={shell.quiet} onSure={() => keep(withoutLastRound(sheet))}>{t.undo}</Sure>
              <Sure className={shell.quiet} onSure={() => { store(gameNumberKey(game), null); keep({ ...sheet, rounds: [], closers: [], scarecrows: [] }); }}>{t.newGame}</Sure>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
