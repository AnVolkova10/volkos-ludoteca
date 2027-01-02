import { useState, type FormEvent } from 'react';
import { Icon } from '@/components/Icon';
import { NAME_LENGTH, cleanName, freeColor, idNumber, type Person } from '@/domain/tournament';
import { useT } from '@/i18n';
import { nonce } from '@/live/kept';
import shell from '@/screens/Bleff.module.css';
import { useTournament } from '@/store/useTournament';
import { ColorPicker } from './ColorPicker';
import { Dot } from './Dot';
import { useProblemText, type Lookup } from './lookup';
import styles from './Tournament.module.css';

/** One person being corrected: the name, their colour and their second one, and whether they still play. */
function PersonEditor({ person, onDone }: { person: Person; onDone: () => void }) {
  const t = useT().tournament;
  const saving = useTournament(state => state.saving);
  const savePerson = useTournament(state => state.savePerson);
  const [name, setName] = useState(person.name);
  const [color, setColor] = useState(person.color);
  const [color2, setColor2] = useState(person.color2);
  const save = async (change: Partial<Person> = {}) => {
    const clean = cleanName(name);
    if (!clean) return;
    if (await savePerson({ id: person.id, name: clean, color, color2: color2 === color ? '' : color2, active: person.active, ...change })) onDone();
  };
  return (
    <form className={styles.editor} onSubmit={event => { event.preventDefault(); void save(); }}>
      <label className={shell.field}><span>{t.personName}</span><input type="text" value={name} maxLength={NAME_LENGTH} autoComplete="off" onChange={event => setName(event.target.value)} /></label>
      <ColorPicker value={color} onChange={setColor} label={t.color} />
      <ColorPicker value={color2 === color ? '' : color2} onChange={setColor2} label={t.color2} none taken={[color]} />
      <div className={styles.pair}>
        <button type="submit" className={shell.primary} disabled={saving || cleanName(name) === ''}>{saving ? t.saving : t.save}</button>
        <button type="button" className={shell.secondary} disabled={saving} onClick={() => void save({ active: !person.active })}>{person.active ? t.retire : t.bringBack}</button>
      </div>
    </form>
  );
}

/** Everyone who plays: each with an id that never changes, a name that can be corrected, and a colour. */
export function PeoplePage({ lookup, editing }: { lookup: Lookup; editing: boolean }) {
  const t = useT().tournament;
  const saving = useTournament(state => state.saving);
  const savePerson = useTournament(state => state.savePerson);
  const dismiss = useTournament(state => state.dismiss);
  const problem = useProblemText();
  const people = [...lookup.tournament.people].sort((a, b) => Number(b.active) - Number(a.active) || idNumber(a.id) - idNumber(b.id));
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string | null>(null);
  const [color2, setColor2] = useState('');
  // The number of the person being added: the same one until the backend keeps them, so sent twice it is one person.
  const [token, setToken] = useState(nonce);
  const chosen = color ?? freeColor(people.filter(person => person.active).map(person => person.color));

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const clean = cleanName(name);
    if (!clean) return;
    if (await savePerson({ name: clean, color: chosen, color2: color2 === chosen ? '' : color2, token })) { setName(''); setColor(null); setColor2(''); setToken(nonce()); }
  };

  return (
    <>
      <header className={styles.head}><h1>{t.people}</h1><p>{t.peopleHint}</p></header>
      <section className={shell.card}>
        {people.length === 0 && <p className={styles.empty}>{t.noPeople}</p>}
        <ul className={styles.list}>
          {people.map(person => (
            <li key={person.id} data-retired={!person.active}>
              <div className={styles.personRow}>
                <span className={styles.dots}><Dot color={person.color} size={16} />{person.color2 && <Dot color={person.color2} size={10} />}</span>
                <span className={styles.who}>{person.name}</span>
                {!person.active && <span className={styles.tag}>{t.retired}</span>}
                <span className={styles.id}>{person.id}</span>
                {editing && <button type="button" className={styles.icon} aria-expanded={open === person.id} aria-label={t.edit(person.name)} title={t.edit(person.name)} onClick={() => { dismiss(); setOpen(open === person.id ? null : person.id); }}><Icon name={open === person.id ? 'close' : 'pencil'} size={18} /></button>}
              </div>
              {editing && open === person.id && <PersonEditor key={person.id} person={person} onDone={() => setOpen(null)} />}
            </li>
          ))}
        </ul>
      </section>

      {editing && (
        <form className={shell.card} onSubmit={event => void add(event)}>
          <h2 className={shell.label}>{t.newPerson}</h2>
          <label className={shell.field}><span>{t.personName}</span><input type="text" value={name} maxLength={NAME_LENGTH} autoComplete="off" autoCapitalize="words" enterKeyHint="done" onChange={event => setName(event.target.value)} /></label>
          <ColorPicker value={chosen} onChange={setColor} label={t.color} />
          <ColorPicker value={color2 === chosen ? '' : color2} onChange={setColor2} label={t.color2} none taken={[chosen]} />
          <p className={styles.hint}>{t.color2Hint}</p>
          <button type="submit" className={shell.primary} disabled={saving || cleanName(name) === ''}>{saving ? t.saving : t.add}</button>
        </form>
      )}
      {problem && <p className={shell.problem} role="alert">{problem}</p>}
    </>
  );
}
