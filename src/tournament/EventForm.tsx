import { useState, type FormEvent } from 'react';
import { goBack, navigate } from '@/app/router';
import { Icon } from '@/components/Icon';
import { Sure } from '@/components/Sure';
import { DISCIPLINES, EVENT_NAME_LENGTH, NAME_LENGTH, PERSON_COLORS, cleanName, freeColor, isDay, playsOfEvent, today, type GameEvent, type Seat, type Slot } from '@/domain/tournament';
import { useT } from '@/i18n';
import { nonce } from '@/live/kept';
import shell from '@/screens/Bleff.module.css';
import { useTournament } from '@/store/useTournament';
import { Dot } from './Dot';
import { useProblemText, type Lookup } from './lookup';
import { TOURNAMENT, eventPath } from './paths';
import styles from './Tournament.module.css';

/** The next colour nobody else in the edition wears, after the one this seat has. */
function nextColor(seats: Seat[], seat: Seat): string {
  const taken = seats.filter(other => other.person !== seat.person).map(other => other.color);
  const free = PERSON_COLORS.filter(color => !taken.includes(color));
  const from = free.length > 0 ? free : [...PERSON_COLORS];
  return from[(from.indexOf(seat.color as typeof PERSON_COLORS[number]) + 1) % from.length];
}

/** An edition being made or changed: its name and day, who plays with which colour, and its games in order. */
export function EventForm({ lookup, existing }: { lookup: Lookup; existing?: GameEvent }) {
  const t = useT().tournament;
  const saving = useTournament(state => state.saving);
  const saveEvent = useTournament(state => state.saveEvent);
  const savePerson = useTournament(state => state.savePerson);
  const problem = useProblemText();
  const [name, setName] = useState(existing?.name ?? '');
  const [date, setDate] = useState(existing?.date ?? today());
  const [seats, setSeats] = useState<Seat[]>(existing?.seats ?? []);
  const [games, setGames] = useState<Slot[]>(existing?.games ?? []);
  const [newName, setNewName] = useState('');
  const [tried, setTried] = useState(false);
  // The numbers of what this form adds: the same ones until the backend keeps each, so sent twice it is added once.
  const [token] = useState(nonce);
  const [personToken, setPersonToken] = useState(nonce);

  const seated = (person: string) => seats.some(seat => seat.person === person);
  // Whoever still plays, and whoever is already in the edition even if they left since.
  const people = lookup.tournament.people.filter(person => person.active || seated(person.id));
  const toggle = (person: string, own: string) => {
    if (seated(person)) { setSeats(seats.filter(seat => seat.person !== person)); return; }
    const taken = seats.map(seat => seat.color);
    setSeats([...seats, { person, color: taken.includes(own) ? freeColor(taken) : own }]);
  };
  const addPerson = async (event: FormEvent) => {
    event.preventDefault();
    const clean = cleanName(newName);
    if (!clean) return;
    const color = freeColor(seats.map(seat => seat.color));
    const person = await savePerson({ name: clean, color, token: personToken });
    if (!person) return;
    setSeats(now => (now.some(seat => seat.person === person.id) ? now : [...now, { person: person.id, color }]));
    setNewName('');
    setPersonToken(nonce());
  };

  const planned = (gameId: number) => games.some(slot => slot.gameId === gameId);
  const move = (index: number, by: number) => {
    const next = [...games];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setGames(next);
  };

  const missing = cleanName(name, EVENT_NAME_LENGTH) === '' ? t.needName : !isDay(date) ? t.needDay : seats.length === 0 ? t.needSeats : '';
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (missing) return;
    const saved = await saveEvent({ id: existing?.id, name: cleanName(name, EVENT_NAME_LENGTH), date, seats, games, closed: existing?.closed ?? false, active: true, ...(existing ? {} : { token }) });
    if (!saved) return;
    if (existing) goBack(eventPath(saved.id));
    else navigate(eventPath(saved.id), {}, { replace: true });
  };
  const archive = async () => {
    if (existing && await saveEvent({ ...existing, active: false })) navigate(TOURNAMENT, {}, { replace: true });
  };

  return (
    <>
      <header className={styles.head}><h1>{existing ? t.editEditionTitle : t.newEditionTitle}</h1></header>

      <form id="edition" className={shell.card} onSubmit={event => void submit(event)}>
        <label className={shell.field}><span>{t.name}</span><input type="text" value={name} maxLength={EVENT_NAME_LENGTH} placeholder={t.editionPlaceholder} autoComplete="off" onChange={event => setName(event.target.value)} /></label>
        <label className={shell.field}><span>{t.day}</span><input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
      </form>

      <section className={shell.card}>
        <h2 className={shell.label}>{t.whoPlays}</h2>
        {people.length > 0 && (
          <div className={styles.chips}>
            {people.map(person => <button key={person.id} type="button" className={styles.chip} aria-pressed={seated(person.id)} onClick={() => toggle(person.id, person.color)}>{person.name}</button>)}
          </div>
        )}
        {seats.length > 0 && (
          <>
            <ul className={styles.list}>
              {seats.map(seat => (
                <li key={seat.person} className={styles.personRow}>
                  <button type="button" className={styles.colorButton} aria-label={t.colorOf(lookup.nameOf(seat.person), t.colors[seat.color] ?? seat.color)} onClick={() => setSeats(seats.map(other => (other.person === seat.person ? { ...other, color: nextColor(seats, seat) } : other)))}><Dot color={seat.color} size={20} /></button>
                  <span className={styles.who}>{lookup.nameOf(seat.person)}</span>
                  <span className={styles.id}>{t.colors[seat.color] ?? seat.color}</span>
                  <button type="button" className={styles.icon} aria-label={t.remove(lookup.nameOf(seat.person))} onClick={() => setSeats(seats.filter(other => other.person !== seat.person))}><Icon name="close" size={18} /></button>
                </li>
              ))}
            </ul>
            <p className={styles.hint}>{t.colorHint}</p>
          </>
        )}
        <form className={styles.inline} onSubmit={event => void addPerson(event)}>
          <label className={shell.field}><span>{t.newPerson}</span><input type="text" value={newName} maxLength={NAME_LENGTH} autoComplete="off" autoCapitalize="words" enterKeyHint="done" onChange={event => setNewName(event.target.value)} /></label>
          <button type="submit" className={shell.secondary} disabled={saving || cleanName(newName) === ''}>{t.add}</button>
        </form>
      </section>

      <section className={shell.card}>
        <h2 className={shell.label}>{t.gamesInOrder}</h2>
        {games.length > 0 && (
          <ol className={styles.list}>
            {games.map((slot, index) => {
              const gameName = lookup.gameName(slot.gameId);
              return (
                <li key={slot.gameId} className={styles.gameRow}>
                  <span className={styles.gameName}><span aria-hidden="true">{lookup.game(slot.gameId)?.emoji} </span>{gameName}</span>
                  <span className={styles.gameTools}>
                    <button type="button" className={styles.icon} disabled={index === 0} aria-label={t.moveUp(gameName)} onClick={() => move(index, -1)}><span className={styles.turnUp}><Icon name="back" size={18} /></span></button>
                    <button type="button" className={styles.icon} disabled={index === games.length - 1} aria-label={t.moveDown(gameName)} onClick={() => move(index, 1)}><span className={styles.turnDown}><Icon name="back" size={18} /></span></button>
                    <button type="button" className={styles.icon} aria-label={t.remove(gameName)} onClick={() => setGames(games.filter(other => other.gameId !== slot.gameId))}><Icon name="close" size={18} /></button>
                  </span>
                  <label className={styles.select}>
                    <span className="visually-hidden">{t.discipline}: {gameName}</span>
                    <select value={slot.discipline} onChange={event => setGames(games.map(other => (other.gameId === slot.gameId ? { ...other, discipline: event.target.value } : other)))}>
                      <option value="">{t.noDiscipline}</option>
                      {DISCIPLINES.map(discipline => <option key={discipline.key} value={discipline.key}>{discipline.sign} {t.disciplines[discipline.key]}</option>)}
                    </select>
                  </label>
                </li>
              );
            })}
          </ol>
        )}
        <label className={styles.select}>
          <span className="visually-hidden">{t.addGame}</span>
          <select value="" onChange={event => { if (event.target.value) setGames([...games, { gameId: Number(event.target.value), discipline: '' }]); }}>
            <option value="">{t.addGame}…</option>
            {lookup.shelf.filter(game => !planned(game.id)).map(game => <option key={game.id} value={game.id}>{game.emoji} {game.name}</option>)}
          </select>
        </label>
      </section>

      {tried && missing && <p className={shell.problem} role="alert">{missing}</p>}
      {problem && <p className={shell.problem} role="alert">{problem}</p>}
      <button type="submit" form="edition" className={shell.primary} disabled={saving}>{saving ? t.saving : t.save}</button>
      {/* An edition with plays is not deleted: its plays would be left behind, counting for an edition nobody can open. */}
      {existing && (playsOfEvent(lookup.tournament.plays, existing.id).length > 0
        ? <p className={styles.hint} data-center="true">{t.archiveNeedsEmpty}</p>
        : <Sure className={styles.quiet} disabled={saving} onSure={() => void archive()}>{t.archiveEdition}</Sure>)}
    </>
  );
}
