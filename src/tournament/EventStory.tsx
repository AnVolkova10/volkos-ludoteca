import { useMemo } from 'react';
import { formatNumber } from '@/domain/format';
import { eventFacts, progress } from '@/domain/stats';
import type { GameEvent } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import { Chart } from './Chart';
import type { Lookup } from './lookup';
import styles from './Tournament.module.css';

/**
 * «Cómo se fue dando»: under an edition's table, folded as the detail of a play is. How the points grew game by
 * game, and what can be said of the edition from its plays. A fact that needs what was not noted is not shown.
 */
export function EventStory({ event, lookup }: { event: GameEvent; lookup: Lookup }) {
  const t = useT().tournament;
  const lang = useLang();
  const went = useMemo(() => progress(event, lookup.tournament.plays), [event, lookup.tournament.plays]);
  const facts = useMemo(() => eventFacts(event, lookup.tournament), [event, lookup.tournament]);
  if (went.plays.length === 0) return null;
  const number = (value: number) => formatNumber(value, lang);
  const names = (people: string[]) => people.map(lookup.nameOf).join(t.and);
  const sign = (gameId: number) => lookup.game(gameId)?.emoji || '🎲';
  const rows: [string, React.ReactNode][] = [];
  rows.push([t.story.whoWon, facts.winners.map(({ play, people }) => <span key={play.id}><span aria-hidden="true">{sign(play.gameId)} </span>{names(people)}</span>)]);
  if (facts.mostWins) rows.push([t.story.mostWins, t.story.wonOf(names(facts.mostWins.people), facts.mostWins.wins, facts.mostWins.of)]);
  if (facts.lead) rows.push('wire' in facts.lead ? [t.story.wire, t.story.wireBy(lookup.nameOf(facts.lead.wire))] : [t.story.leadChanges, t.story.changes(facts.lead.changes)]);
  if (facts.closest) rows.push([t.story.closest, facts.closest.tied
    ? (facts.closest.first === null ? t.story.tiedFirst(lookup.gameName(facts.closest.play.gameId)) : t.story.tiedAt(lookup.gameName(facts.closest.play.gameId), number(facts.closest.first)))
    : t.story.gap(lookup.gameName(facts.closest.play.gameId), number(facts.closest.first as number), number(facts.closest.second as number))]);
  if (facts.widest) rows.push([t.story.widest, t.story.gap(lookup.gameName(facts.widest.play.gameId), number(facts.widest.first), number(facts.widest.second))]);
  if (facts.comeback) rows.push([t.story.comeback, t.story.climbed(lookup.nameOf(facts.comeback.person), facts.comeback.from, facts.comeback.to)]);
  for (const record of facts.records) rows.push([t.story.record, t.story.recordOf(lookup.gameName(record.play.gameId), lookup.nameOf(record.person), number(record.score), number(record.before))]);
  if (facts.averagePlace.length > 0 && went.plays.length >= 2) rows.push([t.story.averagePlace, facts.averagePlace.map(item => <span key={item.person}>{lookup.nameOf(item.person)} <small>{number(item.place)}</small></span>)]);
  if (facts.versus) rows.push([t.story.versus(facts.versus.previous.name), facts.versus.moves.map(move => <span key={move.person}>{lookup.nameOf(move.person)} <small>{t.story.moved(move.from, move.to)}</small></span>)]);
  return (
    <details className={styles.story}>
      <summary>{t.story.title}</summary>
      <Chart label={t.story.chart} format={number} ticks={went.plays.map(play => sign(play.gameId))}
        lines={went.people.map(person => ({ id: person, name: lookup.nameOf(person), color: lookup.colorOf(person, event), values: went.lines[person] }))} />
      <dl className={styles.facts}>
        {rows.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </details>
  );
}
