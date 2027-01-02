import { useMemo, useState } from 'react';
import { formatNumber } from '@/domain/format';
import { personCards, scopes, story, totals, yearAwards, type Only } from '@/domain/stats';
import { disciplineOf } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import shell from '@/screens/Bleff.module.css';
import { usePrefs } from '@/store/usePrefs';
import { Chart } from './Chart';
import { Dot } from './Dot';
import type { Lookup } from './lookup';
import styles from './Tournament.module.css';

/** The first person of the tournament: the one who keeps it. She can be left out of the totals on a device. */
const KEEPER = 'P1';

/**
 * The tournaments as one: every play of every edition added up. Who has the most points, who won what, each game's
 * best score, who ended above whom, each person up close, the awards of each year. A loose play is not of a
 * tournament and does not count. It can look at one year or one discipline only. Whoever holds the key can leave the
 * keeper of the tournament out of it on that device, with a button that says little: the others keep the points and
 * places they had, and nothing on the page says someone is missing.
 */
export function StatsPage({ lookup, editing }: { lookup: Lookup; editing: boolean }) {
  const t = useT().tournament;
  const lang = useLang();
  const hideKeeper = usePrefs(state => state.hideKeeper);
  const setHideKeeper = usePrefs(state => state.setHideKeeper);
  const keeper = lookup.person(KEEPER);
  const without = hideKeeper && keeper !== undefined;
  const canHide = editing || hideKeeper;
  const [year, setYear] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [pair, setPair] = useState<[string, string]>(['', '']);
  const tournament = lookup.tournament;
  const reach = useMemo(() => scopes(tournament), [tournament]);
  const all = useMemo(() => {
    const hidden = without ? [KEEPER] : [];
    const only: Only = { year: year || undefined, discipline: discipline || undefined };
    return { sums: totals(tournament, hidden, only), cards: personCards(tournament, hidden, only), told: story(tournament, hidden, only), years: yearAwards(tournament, hidden) };
  }, [tournament, without, year, discipline]);
  const { sums, cards, told, years } = all;
  const number = (value: number) => formatNumber(value, lang);
  const names = (people: string[]) => people.map(lookup.nameOf).join(t.and);
  const sign = (gameId: number) => lookup.game(gameId)?.emoji || '🎲';
  const disciplineName = (key: string) => t.disciplines[key as keyof typeof t.disciplines] ?? key;
  const most = sums.people[0]?.points ?? 0;
  const pairs = sums.rivalries.filter(one => one.met >= 2).slice(0, 8);
  // Two people side by side: the first two of the table until others are chosen, or when a chosen one is not there.
  const left = sums.people.find(row => row.person === pair[0]) ?? sums.people[0];
  const right = sums.people.find(row => row.person === pair[1] && row.person !== left?.person) ?? sums.people.find(row => row.person !== left?.person);
  const meeting = left && right ? sums.rivalries.find(one => (one.a === left.person && one.b === right.person) || (one.a === right.person && one.b === left.person)) : undefined;
  const above = (who: string) => (meeting ? (meeting.a === who ? meeting.aAbove : meeting.bAbove) : 0);
  const filtered = year !== '' || discipline !== '';

  return (
    <>
      <header className={styles.head}>
        <h1>{t.stats.title}</h1>
        <p>{t.stats.intro(sums.editions.length)}</p>
      </header>
      {(reach.years.length > 1 || reach.disciplines.length > 1 || (canHide && keeper)) && (
        <div className={styles.scope}>
          {reach.years.length > 1 && (
            <label><span>{t.stats.year}</span>
              <span className={styles.select}><select value={year} onChange={changed => setYear(changed.target.value)}><option value="">{t.stats.allYears}</option>{reach.years.map(one => <option key={one} value={one}>{one}</option>)}</select></span>
            </label>
          )}
          {reach.disciplines.length > 1 && (
            <label><span>{t.stats.discipline}</span>
              <span className={styles.select}><select value={discipline} onChange={changed => setDiscipline(changed.target.value)}><option value="">{t.stats.allDisciplines}</option>{reach.disciplines.map(one => <option key={one} value={one}>{disciplineOf(one)?.sign} {disciplineName(one)}</option>)}</select></span>
            </label>
          )}
          {/* Quiet on purpose: an eye, for whoever holds the key. What it does is said only to who looks for it. */}
          {/* Where she is already left out the eye stays without the key too, so it can always be undone. */}
          {canHide && keeper && (
            <button type="button" className={styles.eye} aria-pressed={hideKeeper} aria-label={hideKeeper ? t.stats.show(keeper.name) : t.stats.hide(keeper.name)} title={hideKeeper ? t.stats.show(keeper.name) : t.stats.hide(keeper.name)} onClick={() => setHideKeeper(!hideKeeper)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="2.800" />{hideKeeper && <path d="M4 4l16 16" />}
              </svg>
            </button>
          )}
        </div>
      )}
      {sums.people.length === 0 && <p className={styles.empty}>{filtered ? t.stats.nothingThere : t.stats.empty}</p>}
      {sums.people.length > 0 && (
        <div className={styles.columns}>
          <div>
            <section className={shell.card}>
              <h2 className={shell.label}>{t.stats.everyone}</h2>
              <ol className={styles.totals}>
                {sums.people.map((row, index) => (
                  <li key={row.person} data-first={row.points === most}>
                    <span className={styles.place}>{index > 0 && sums.people[index - 1].points === row.points ? '' : index + 1}</span>
                    <span className={styles.who}><Dot color={lookup.colorOf(row.person)} /><span>{lookup.nameOf(row.person)}</span></span>
                    <span className={styles.sum}>{t.points(number(row.points))}</span>
                    <span className={styles.made}>{t.stats.made(row.editions, row.editionsWon, row.wins, row.plays)}</span>
                    <span className={styles.made}>{t.stats.podiums(row.podiums[0], row.podiums[1], row.podiums[2])}{row.averagePlace !== null && ` · ${t.stats.average(number(row.averagePlace))}`}{row.streak >= 2 && ` · ${t.stats.streak(row.streak)}`}</span>
                  </li>
                ))}
              </ol>
            </section>
            {sums.editions.length >= 2 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.byEdition}</h2>
                <Chart label={t.stats.byEdition} format={number} ticks={sums.editions.map(event => event.id)}
                  lines={sums.people.map(row => ({ id: row.person, name: lookup.nameOf(row.person), color: lookup.colorOf(row.person), values: sums.lines[row.person] }))} />
              </section>
            )}
            <section className={shell.card}>
              <h2 className={shell.label}>{t.stats.eachOne}</h2>
              {cards.map(card => (
                <details key={card.person} className={styles.story}>
                  <summary><Dot color={lookup.colorOf(card.person)} />{lookup.nameOf(card.person)}</summary>
                  <dl className={styles.facts}>
                    <div><dt>{t.stats.winRate}</dt><dd>{t.stats.winsOfTen(Math.round(card.winRate * 100))}</dd></div>
                    <div><dt>{t.stats.perEdition}</dt><dd>{t.points(number(card.pointsPerEdition))}</dd></div>
                    {card.discipline && <div><dt>{t.stats.theirDiscipline}</dt><dd><span><span aria-hidden="true">{disciplineOf(card.discipline.key)?.sign} </span>{disciplineName(card.discipline.key)} <small>{t.stats.pointsAGame(number(card.discipline.average))}</small></span></dd></div>}
                    {card.game && <div><dt>{t.stats.theirGame}</dt><dd><span><span aria-hidden="true">{sign(card.game.gameId)} </span>{lookup.gameName(card.game.gameId)} <small>{t.stats.average(number(card.game.averagePlace))}</small></span></dd></div>}
                    {card.beats && <div><dt>{t.stats.beats}</dt><dd>{lookup.nameOf(card.beats.person)} <small>{card.beats.above} – {card.beats.below}</small></dd></div>}
                    {card.nemesis && <div><dt>{t.stats.nemesis}</dt><dd>{lookup.nameOf(card.nemesis.person)} <small>{card.nemesis.above} – {card.nemesis.below}</small></dd></div>}
                    {card.podiumRun >= 2 && <div><dt>{t.stats.podiumRun}</dt><dd>{t.stats.inARow(card.podiumRun)}</dd></div>}
                    {card.neverLast && <div><dt>{t.stats.neverLast}</dt><dd>{t.stats.neverLastYes(card.plays)}</dd></div>}
                  </dl>
                </details>
              ))}
            </section>
            {left && right && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.compare}</h2>
                <div className={styles.versus}>
                  <span className={styles.select}><select aria-label={t.stats.compareFirst} value={left.person} onChange={changed => setPair([changed.target.value, right.person === changed.target.value ? left.person : right.person])}>{sums.people.map(row => <option key={row.person} value={row.person}>{lookup.nameOf(row.person)}</option>)}</select></span>
                  <span className={styles.select}><select aria-label={t.stats.compareSecond} value={right.person} onChange={changed => setPair([left.person === changed.target.value ? right.person : left.person, changed.target.value])}>{sums.people.map(row => <option key={row.person} value={row.person}>{lookup.nameOf(row.person)}</option>)}</select></span>
                </div>
                <table className={styles.duel}>
                  <tbody>
                    <tr><td>{number(left.points)}</td><th scope="row">{t.stats.everyone}</th><td>{number(right.points)}</td></tr>
                    <tr><td>{left.wins}</td><th scope="row">{t.stats.gamesWon}</th><td>{right.wins}</td></tr>
                    <tr><td>{left.editionsWon}</td><th scope="row">{t.stats.editionsWon}</th><td>{right.editionsWon}</td></tr>
                    <tr><td>{left.averagePlace === null ? '·' : number(left.averagePlace)}</td><th scope="row">{t.stats.averageHead}</th><td>{right.averagePlace === null ? '·' : number(right.averagePlace)}</td></tr>
                    <tr><td>{above(left.person)}</td><th scope="row">{t.stats.headToHead}{meeting && <small>{t.stats.met(meeting.met)}</small>}</th><td>{above(right.person)}</td></tr>
                  </tbody>
                </table>
              </section>
            )}
          </div>
          <div>
            {!filtered && years.length > 0 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.awards}</h2>
                {years.map(award => (
                  <div key={award.year} className={styles.yearBlock}>
                    <h3>{t.stats.yearOf(award.year, award.editions)}</h3>
                    <dl className={styles.facts}>
                      <div><dt>{t.stats.champion}</dt><dd>{names(award.champion.people)} <small>{t.points(number(award.champion.points))}</small></dd></div>
                      {award.mostWins && <div><dt>{t.stats.mostWins}</dt><dd>{names(award.mostWins.people)} <small>{award.mostWins.wins}</small></dd></div>}
                      {award.steadiest && <div><dt>{t.stats.steadiest}</dt><dd>{names(award.steadiest.people)} <small>{number(award.steadiest.place)}</small></dd></div>}
                      {award.mostPresent && <div><dt>{t.stats.mostPresent}</dt><dd>{names(award.mostPresent.people)} <small>{t.stats.editionsCount(award.mostPresent.editions)}</small></dd></div>}
                    </dl>
                  </div>
                ))}
              </section>
            )}
            {(told.closest || told.widest || told.bestEdition || told.tightestEdition) && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.remembered}</h2>
                <dl className={styles.facts}>
                  {told.closest && <div><dt>{t.stats.closestEver}</dt><dd>{told.closest.tied ? (told.closest.first === null ? t.story.tiedFirst(lookup.gameName(told.closest.play.gameId)) : t.story.tiedAt(lookup.gameName(told.closest.play.gameId), number(told.closest.first))) : t.story.gap(lookup.gameName(told.closest.play.gameId), number(told.closest.first as number), number(told.closest.second as number))} <small>{told.closest.play.eventId}</small></dd></div>}
                  {told.widest && <div><dt>{t.stats.widestEver}</dt><dd>{t.story.gap(lookup.gameName(told.widest.play.gameId), number(told.widest.first), number(told.widest.second))} <small>{told.widest.play.eventId}</small></dd></div>}
                  {told.bestEdition && <div><dt>{t.stats.bestEdition}</dt><dd>{lookup.nameOf(told.bestEdition.person)} <small>{t.points(number(told.bestEdition.points))}, {told.bestEdition.event.id}</small></dd></div>}
                  {told.tightestEdition && sums.editions.filter(event => event.closed).length >= 2 && <div><dt>{t.stats.tightestEdition}</dt><dd>{told.tightestEdition.event.name} <small>{t.points(number(told.tightestEdition.by))}</small></dd></div>}
                </dl>
              </section>
            )}
            {pairs.length > 0 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.headToHead}</h2>
                <p className={styles.hint}>{t.stats.headToHeadHelp}</p>
                <ul className={styles.pairs}>
                  {pairs.map(one => (
                    <li key={`${one.a} ${one.b}`}>
                      <span className={styles.side}><Dot color={lookup.colorOf(one.a)} /><span>{lookup.nameOf(one.a)}</span></span>
                      <span className={styles.score}>{one.aAbove} – {one.bAbove}<small>{t.stats.met(one.met)}</small></span>
                      <span className={styles.side}><span>{lookup.nameOf(one.b)}</span><Dot color={lookup.colorOf(one.b)} /></span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {sums.disciplines.length > 0 && !discipline && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.byDiscipline}</h2>
                <dl className={styles.facts}>
                  {sums.disciplines.map(item => <div key={item.key}><dt><span aria-hidden="true">{disciplineOf(item.key)?.sign} </span>{disciplineName(item.key)}</dt><dd>{names(item.people)} <small>{t.points(number(item.points))}</small></dd></div>)}
                </dl>
              </section>
            )}
            {sums.records.length > 0 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.records}</h2>
                <dl className={styles.facts}>
                  {sums.records.map(record => <div key={record.gameId}><dt><span aria-hidden="true">{sign(record.gameId)} </span>{lookup.gameName(record.gameId)}</dt><dd>{number(record.score)} <small>{names(record.people)}, {record.play.eventId}</small></dd></div>)}
                </dl>
              </section>
            )}
            <section className={shell.card}>
              <h2 className={shell.label}>{t.stats.mostPlayed}</h2>
              <dl className={styles.facts}>
                {sums.mostPlayed.slice(0, 8).map(item => <div key={item.gameId}><dt><span aria-hidden="true">{sign(item.gameId)} </span>{lookup.gameName(item.gameId)}</dt><dd>{t.stats.times(item.plays)}</dd></div>)}
              </dl>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
