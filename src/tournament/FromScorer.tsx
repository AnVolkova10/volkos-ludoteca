import { useMemo, useState } from 'react';
import { navigate } from '@/app/router';
import { eventsNewestFirst, matchNames, openEvent } from '@/domain/tournament';
import { useT } from '@/i18n';
import shell from '@/screens/Bleff.module.css';
import { handedOver, rememberPlay, sentOf, tokenOf } from './handoff';
import type { Lookup } from './lookup';
import { EVENT_FORM } from './paths';
import { PlayForm } from './PlayForm';
import styles from './Tournament.module.css';

/** Left out on purpose: someone in the scorekeeper who does not count for the tournament. */
const SKIP = '-';

/**
 * A game a scorekeeper handed over, on its way to being a play. Each name typed in the scorekeeper has to be
 * someone of the edition: the ones called the same are matched by themselves, and the rest are asked for. Then it
 * is the form of a play, already filled in, where everything can still be corrected before it is saved.
 */
export function FromScorer({ lookup }: { lookup: Lookup }) {
  const t = useT().tournament;
  const [handoff] = useState(handedOver);
  const sent = handoff ? sentOf(handoff.identity) : undefined;
  // Sent before from this device: the play it became is corrected, in the edition it is in. Also when that play was
  // voided meanwhile: saving it again brings it back. As a new one it would be taken for the voided one, and not count.
  const existing = sent?.playId ? lookup.tournament.plays.find(play => play.id === sent.playId) : undefined;
  const [eventId, setEventId] = useState(() => existing?.eventId ?? openEvent(lookup.tournament.events)?.id ?? '');
  const event = eventId ? lookup.event(eventId) : undefined;
  const candidates = useMemo(() => (event ? event.seats.flatMap(seat => lookup.person(seat.person) ?? []) : lookup.tournament.people.filter(person => person.active)), [event, lookup]);
  const names = handoff?.players ?? [];
  const matched = useMemo(() => matchNames(names, candidates), [names, candidates]);
  // What was chosen by hand for a name nobody is called by, by that name.
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [settled, setSettled] = useState(false);

  if (!handoff) return <p className={styles.empty}>{t.nothingHanded}</p>;
  const who = names.map((name, index) => matched[index] || chosen[name] || '');
  const people = who.filter(person => person !== '' && person !== SKIP);
  const allKnown = who.every(person => person !== '') && new Set(people).size === people.length && people.length > 0;
  const needsAsking = matched.some(person => person === '');

  if (allKnown && (!needsAsking || settled)) {
    const game = lookup.shelf.find(one => one.name.trim().toUpperCase() === handoff.gameName.trim().toUpperCase());
    const rows = names.flatMap((_, index) => (who[index] === SKIP ? [] : [{ person: who[index], score: handoff.scores[index] }]));
    // Round by round, as the scorekeeper kept it, for the people it became.
    const lines = handoff.rounds.map(round => ({ label: round.label, values: Object.fromEntries(names.flatMap((_, index) => (who[index] === SKIP ? [] : [[who[index], round.points[index]]]))) }));
    return (
      <PlayForm
        // The collection may still be on its way: once the game is known, the form starts with it.
        key={`${handoff.identity}:${eventId}:${game?.id ?? 'unknown'}`}
        lookup={lookup}
        existing={existing}
        presetGame={game?.id}
        scorer={{ eventId, rows, lines, source: handoff.source, token: tokenOf(handoff.identity), onSaved: play => rememberPlay(handoff.identity, play.id) }}
      />
    );
  }

  const free = (name: string) => candidates.filter(person => !who.some((taken, index) => taken === person.id && names[index] !== name));
  return (
    <>
      <header className={styles.head}><h1>{t.matchTitle}</h1><p>{t.matchHelp(handoff.gameName)}</p></header>
      <section className={shell.card}>
        <div className={shell.field}>
          <label htmlFor="match-edition">{t.edition}</label>
          <span className={styles.select}>
            <select id="match-edition" value={eventId} disabled={existing !== undefined} onChange={changed => { setEventId(changed.target.value); setChosen({}); }}>
              <option value="">{t.noEdition}</option>
              {eventsNewestFirst(lookup.tournament.events).filter(one => !one.closed || one.id === eventId).map(one => <option key={one.id} value={one.id}>{one.name}</option>)}
            </select>
          </span>
        </div>
        {names.map((name, index) => (
          <div key={name} className={shell.field}>
            <label htmlFor={`match-${index}`}>{t.matchWho(name, handoff.scores[index])}</label>
            <span className={styles.select}>
              <select id={`match-${index}`} value={who[index]} disabled={matched[index] !== ''} onChange={changed => setChosen({ ...chosen, [name]: changed.target.value })}>
                <option value="">{t.matchChoose}…</option>
                {free(name).map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
                <option value={SKIP}>{t.matchSkip}</option>
              </select>
            </span>
          </div>
        ))}
        <p className={styles.hint}>{t.matchMissing}</p>
      </section>
      <button type="button" className={shell.primary} disabled={!allKnown} onClick={() => setSettled(true)}>{t.matchContinue}</button>
      {event && <button type="button" className={styles.quiet} onClick={() => navigate(EVENT_FORM, { id: event.id })}>{t.editEdition}</button>}
    </>
  );
}
