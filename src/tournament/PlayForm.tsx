import { useState, type FormEvent } from 'react';
import { goBack } from '@/app/router';
import { Icon } from '@/components/Icon';
import { Sure } from '@/components/Sure';
import { NOTE_LENGTH, eventsNewestFirst, isDay, openEvent, placesFromScores, pointsFromPlaces, today, typedNumber, validPlaces, type Play } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import { nonce } from '@/live/kept';
import shell from '@/screens/Bleff.module.css';
import { useTournament } from '@/store/useTournament';
import { Dot } from './Dot';
import { useProblemText, type Lookup } from './lookup';
import { TOURNAMENT, eventPath } from './paths';
import styles from './Tournament.module.css';

/** One player of the play being loaded: what was typed for them. Place and points are only used once corrected by hand. */
type Row = { person: string; score: string; place: string; points: string };

const same = (a: number[], b: number[]) => a.length === b.length && a.every((value, index) => value === b[index]);
const emptyRow = (person: string): Row => ({ person, score: '', place: '', points: '' });

/**
 * A play that comes from a scorekeeper: who played and what each one scored, the sheet it was kept on, and the
 * number that makes it one play however many times it is sent.
 */
export interface FromScorer { eventId: string; rows: { person: string; score: number }[]; source: string; sheet: string; token: string; onSaved: (play: Play) => void }

/** How a play that is being corrected was worked out: by itself from its results, or by hand. */
function readPlay(play: Play, shown: (value: number | null) => string) {
  const scores = play.results.map(result => result.score);
  const places = play.results.map(result => result.place);
  const points = play.results.map(result => result.points ?? 0);
  const lowWins = !same(placesFromScores(scores) ?? [], places) && same(placesFromScores(scores, true) ?? [], places);
  return {
    rows: play.results.map(result => ({ person: result.person, score: shown(result.score), place: String(result.place), points: shown(result.points) })),
    lowWins,
    placesByHand: !same(placesFromScores(scores, lowWins) ?? [], places),
    pointsByHand: play.eventId !== '' && !same(pointsFromPlaces(places), points),
  };
}

/**
 * A play being loaded, or corrected. For each player, what they scored in the game, or only their place. Places
 * come from the results and tournament points from the places, by themselves; what the table agreed otherwise is
 * typed over them, and then they stay as typed.
 */
export function PlayForm({ lookup, existing, presetEvent, presetGame, scorer }: { lookup: Lookup; existing?: Play; presetEvent?: string; presetGame?: number; scorer?: FromScorer }) {
  const t = useT().tournament;
  const lang = useLang();
  const saving = useTournament(state => state.saving);
  const savePlay = useTournament(state => state.savePlay);
  const problem = useProblemText();
  // A number as this language writes it: 3,5 in Spanish.
  const shown = (value: number | null) => (value === null ? '' : lang === 'es' ? String(value).replace('.', ',') : String(value));
  const events = eventsNewestFirst(lookup.tournament.events);
  const [start] = useState(() => {
    // From a scorekeeper: its players and what they scored. Places and points are worked out from that, as always.
    if (scorer) return { eventId: existing?.eventId ?? scorer.eventId, rows: scorer.rows.map(row => ({ ...emptyRow(row.person), score: shown(row.score) })), lowWins: false, placesByHand: false, pointsByHand: false };
    if (existing) return { eventId: existing.eventId, ...readPlay(existing, shown) };
    // A new play belongs to the edition it was opened from; opened from a game, to the edition being played today.
    const live = openEvent(lookup.tournament.events);
    const eventId = presetEvent ?? (live && live.date === today() ? live.id : '');
    return { eventId, rows: (lookup.event(eventId)?.seats ?? []).map(seat => emptyRow(seat.person)), lowWins: false, placesByHand: false, pointsByHand: false };
  });
  const [gameId, setGameId] = useState<number | null>(existing?.gameId ?? presetGame ?? null);
  const [eventId, setEventId] = useState(start.eventId);
  const [date, setDate] = useState(existing?.date ?? lookup.event(start.eventId)?.date ?? today());
  const [rows, setRows] = useState<Row[]>(start.rows);
  const [lowWins, setLowWins] = useState(start.lowWins);
  const [placesByHand, setPlacesByHand] = useState(start.placesByHand);
  const [pointsByHand, setPointsByHand] = useState(start.pointsByHand);
  const [note, setNote] = useState(existing?.note ?? '');
  const [tried, setTried] = useState(false);
  const [token] = useState(() => scorer?.token ?? nonce());

  const event = eventId ? lookup.event(eventId) : undefined;
  const inEvent = eventId !== '';
  // Who can be added: everyone in the edition, or everyone who still plays when there is none.
  const playing = (person: string) => rows.some(row => row.person === person);
  const bench = (event ? event.seats.map(seat => seat.person) : lookup.tournament.people.filter(person => person.active).map(person => person.id)).filter(person => !playing(person));

  const scores = rows.map(row => typedNumber(row.score));
  const scoresOk = scores.every(score => score !== undefined);
  const autoPlaces = !placesByHand && scoresOk ? placesFromScores(scores as (number | null)[], lowWins) : null;
  const places = rows.map((row, index) => (placesByHand ? row.place : autoPlaces ? String(autoPlaces[index]) : ''));
  const placeNumbers = places.map(place => (/^\d+$/.test(place.trim()) ? Number(place) : NaN));
  const placesOk = validPlaces(placeNumbers);
  const autoPoints = inEvent && !pointsByHand && placesOk ? pointsFromPlaces(placeNumbers) : null;
  const points = rows.map((row, index) => (pointsByHand ? row.points : autoPoints ? shown(autoPoints[index]) : ''));
  const pointNumbers = points.map(typedNumber);
  const pointsOk = pointNumbers.every(value => typeof value === 'number' && value >= 0);

  const change = (index: number, patch: Partial<Row>) => setRows(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)));
  // The first place typed by hand freezes them all as they are shown, so the others keep what they had.
  const typePlace = (index: number, value: string) => { setPlacesByHand(true); setRows(rows.map((row, at) => ({ ...row, place: at === index ? value : places[at] }))); };
  const typePoints = (index: number, value: string) => { setPointsByHand(true); setRows(rows.map((row, at) => ({ ...row, points: at === index ? value : points[at] }))); };
  const canRecalculate = pointsByHand || (placesByHand && rows.length > 0 && scores.every(score => typeof score === 'number'));
  const recalculate = () => { if (scores.every(score => typeof score === 'number')) setPlacesByHand(false); setPointsByHand(false); };
  const chooseEvent = (next: string) => {
    setEventId(next);
    // A new play nobody typed in yet starts over with that edition's people and day.
    if (!existing && rows.every(row => row.score === '' && row.place === '' && row.points === '')) {
      setRows((lookup.event(next)?.seats ?? []).map(seat => emptyRow(seat.person)));
      setDate(lookup.event(next)?.date ?? today());
    }
  };

  const missing = gameId === null ? t.needGame : !isDay(date) ? t.needDay : rows.length === 0 ? (bench.length === 0 ? t.needPeople : t.needPlayers)
    : !scoresOk ? t.badResult : !placesOk ? t.badPlaces(rows.length) : inEvent && !pointsOk ? t.badPoints : '';
  const done = () => goBack(eventId ? eventPath(eventId) : TOURNAMENT);
  const submit = async (submitted: FormEvent) => {
    submitted.preventDefault();
    setTried(true);
    if (missing || gameId === null) return;
    const results = rows.map((row, index) => ({ person: row.person, score: scores[index] as number | null, place: placeNumbers[index], points: inEvent ? pointNumbers[index] as number : null }));
    const saved = await savePlay({ id: existing?.id, gameId, date, eventId, results, note: note.trim(), ...(scorer ? { source: scorer.source, sheet: scorer.sheet } : {}), ...(existing ? {} : { token }) });
    if (!saved) return;
    scorer?.onSaved(saved);
    done();
  };
  const voidPlay = async () => {
    if (existing && await savePlay({ id: existing.id, gameId: existing.gameId, date: existing.date, eventId: existing.eventId, results: existing.results, active: false })) done();
  };

  const games = existing && !lookup.shelf.some(game => game.id === existing.gameId) && lookup.game(existing.gameId) ? [lookup.game(existing.gameId)!, ...lookup.shelf] : lookup.shelf;

  return (
    <form className={styles.form} onSubmit={submitted => void submit(submitted)}>
      <header className={styles.head}><h1>{existing ? t.editPlay : t.newPlay}</h1></header>

      <section className={shell.card}>
        <div className={shell.field}>
          <label htmlFor="play-game">{t.game}</label>
          <span className={styles.select}>
            <select id="play-game" value={gameId ?? ''} onChange={changed => setGameId(changed.target.value ? Number(changed.target.value) : null)}>
              <option value="">{t.chooseGame}…</option>
              {games.map(game => <option key={game.id} value={game.id}>{game.emoji} {game.name}</option>)}
            </select>
          </span>
        </div>
        <div className={shell.field}>
          <label htmlFor="play-edition">{t.edition}</label>
          <span className={styles.select}>
            <select id="play-edition" value={eventId} onChange={changed => chooseEvent(changed.target.value)}>
              <option value="">{t.noEdition}</option>
              {events.filter(one => !one.closed || one.id === eventId || one.id === presetEvent).map(one => <option key={one.id} value={one.id}>{one.name}</option>)}
            </select>
          </span>
        </div>
        <label className={shell.field}><span>{t.day}</span><input type="date" value={date} onChange={changed => setDate(changed.target.value)} /></label>
      </section>

      <section className={shell.card}>
        <h2 className={shell.label}>{t.whoPlayed}</h2>
        {rows.length > 0 && (
          <div className={styles.entry} data-points={inEvent}>
            {/* What each column is, for the eye: every field says its own name to a screen reader. */}
            <div className={styles.entryHead} aria-hidden="true">
              <span />
              <span>{t.result}</span>
              <span>{t.placeHead}</span>
              {inEvent && <span>{t.pointsHead}</span>}
              <span />
            </div>
            {rows.map((row, index) => {
              const name = lookup.nameOf(row.person);
              return (
                <div key={row.person} className={styles.entryRow}>
                  <span className={styles.entryName}><Dot color={lookup.colorOf(row.person, event)} /><span>{name}</span></span>
                  <input type="text" inputMode="decimal" autoComplete="off" aria-label={t.resultOf(name)} aria-invalid={scores[index] === undefined} value={row.score} onChange={changed => change(index, { score: changed.target.value })} />
                  <input type="text" inputMode="numeric" autoComplete="off" aria-label={t.placeOf(name)} aria-invalid={tried && !placesOk} data-auto={!placesByHand} value={places[index]} onChange={changed => typePlace(index, changed.target.value)} />
                  {inEvent && <input type="text" inputMode="decimal" autoComplete="off" aria-label={t.pointsOf(name)} aria-invalid={tried && pointNumbers[index] === undefined} data-auto={!pointsByHand} value={points[index]} onChange={changed => typePoints(index, changed.target.value)} />}
                  <button type="button" className={styles.icon} aria-label={t.takeOut(name)} title={t.takeOut(name)} onClick={() => setRows(rows.filter(other => other.person !== row.person))}><Icon name="close" size={16} /></button>
                </div>
              );
            })}
          </div>
        )}
        {bench.length > 0 && (
          <div className={styles.bench}>
            {rows.length > 0 && <span className={styles.hint}>{t.didNotPlay}</span>}
            <div className={styles.chips}>
              {bench.map(person => <button key={person} type="button" className={styles.chip} onClick={() => setRows([...rows, emptyRow(person)])}>+ {lookup.nameOf(person)}</button>)}
            </div>
          </div>
        )}
        {rows.length === 0 && bench.length === 0 && <p className={styles.empty}>{t.needPeople}</p>}
        {rows.length > 0 && (
          <>
            <p className={styles.hint}>{t.resultHelp}</p>
            <p className={styles.hint}>{placesByHand || pointsByHand ? t.byHand : t.proposed} {canRecalculate && <button type="button" className={styles.link} onClick={recalculate}>{t.recalculate}</button>}</p>
            <label className={styles.check}><input type="checkbox" checked={lowWins} onChange={changed => setLowWins(changed.target.checked)} /><span>{t.lowWins}</span></label>
          </>
        )}
      </section>

      <section className={shell.card}>
        <label className={shell.field}><span>{t.note}</span><input type="text" value={note} maxLength={NOTE_LENGTH} placeholder={t.notePlaceholder} autoComplete="off" onChange={changed => setNote(changed.target.value)} /></label>
      </section>

      {tried && missing && <p className={shell.problem} role="alert">{missing}</p>}
      {problem && <p className={shell.problem} role="alert">{problem}</p>}
      <button type="submit" className={shell.primary} disabled={saving}>{saving ? t.saving : t.save}</button>
      {existing && <Sure className={styles.quiet} disabled={saving} onSure={() => void voidPlay()}>{t.voidPlay}</Sure>}
    </form>
  );
}
