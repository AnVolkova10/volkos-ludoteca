import { useMemo } from 'react';
import { formatNumber } from '@/domain/format';
import { totals } from '@/domain/stats';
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
 * best score, who ended above whom. A loose play is not of a tournament and does not count. Whoever holds the key
 * can leave the keeper of the tournament out of it on that device; the others keep the points and places they had.
 */
export function StatsPage({ lookup, editing }: { lookup: Lookup; editing: boolean }) {
  const t = useT().tournament;
  const lang = useLang();
  const hideKeeper = usePrefs(state => state.hideKeeper);
  const setHideKeeper = usePrefs(state => state.setHideKeeper);
  const keeper = lookup.person(KEEPER);
  const hidden = hideKeeper && keeper ? [KEEPER] : [];
  const all = useMemo(() => totals(lookup.tournament, hidden), [lookup.tournament, hidden.length]);
  const number = (value: number) => formatNumber(value, lang);
  const sign = (gameId: number) => lookup.game(gameId)?.emoji || '🎲';
  const most = all.people[0]?.points ?? 0;
  const pairs = all.rivalries.filter(pair => pair.met >= 2).slice(0, 8);

  return (
    <>
      <header className={styles.head}><h1>{t.stats.title}</h1><p>{t.stats.intro(all.editions.length)}</p></header>
      {all.people.length === 0 && <p className={styles.empty}>{t.stats.empty}</p>}
      {all.people.length > 0 && (
        <div className={styles.columns}>
          <div>
            <section className={shell.card}>
              <h2 className={shell.label}>{t.stats.everyone}</h2>
              <ol className={styles.totals}>
                {all.people.map((row, index) => (
                  <li key={row.person} data-first={row.points === most}>
                    <span className={styles.place}>{index > 0 && all.people[index - 1].points === row.points ? '' : index + 1}</span>
                    <span className={styles.who}><Dot color={lookup.colorOf(row.person)} /><span>{lookup.nameOf(row.person)}</span></span>
                    <span className={styles.sum}>{t.points(number(row.points))}</span>
                    <span className={styles.made}>{t.stats.made(row.editions, row.editionsWon, row.wins, row.plays)}</span>
                    <span className={styles.made}>{t.stats.podiums(row.podiums[0], row.podiums[1], row.podiums[2])}{row.averagePlace !== null && ` · ${t.stats.average(number(row.averagePlace))}`}{row.streak >= 2 && ` · ${t.stats.streak(row.streak)}`}</span>
                  </li>
                ))}
              </ol>
            </section>
            {all.editions.length >= 2 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.byEdition}</h2>
                <Chart label={t.stats.byEdition} format={number} ticks={all.editions.map(event => event.id)}
                  lines={all.people.map(row => ({ id: row.person, name: lookup.nameOf(row.person), color: lookup.colorOf(row.person), values: all.lines[row.person] }))} />
              </section>
            )}
            {pairs.length > 0 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.headToHead}</h2>
                <p className={styles.hint}>{t.stats.headToHeadHelp}</p>
                <ul className={styles.pairs}>
                  {pairs.map(pair => (
                    <li key={`${pair.a} ${pair.b}`}>
                      <span className={styles.side}><Dot color={lookup.colorOf(pair.a)} /><span>{lookup.nameOf(pair.a)}</span></span>
                      <span className={styles.score}>{pair.aAbove} – {pair.bAbove}<small>{t.stats.met(pair.met)}</small></span>
                      <span className={styles.side}><span>{lookup.nameOf(pair.b)}</span><Dot color={lookup.colorOf(pair.b)} /></span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <div>
            {all.disciplines.length > 0 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.byDiscipline}</h2>
                <dl className={styles.facts}>
                  {all.disciplines.map(item => { const discipline = disciplineOf(item.key); return (
                    <div key={item.key}><dt><span aria-hidden="true">{discipline?.sign} </span>{t.disciplines[item.key as keyof typeof t.disciplines]}</dt><dd>{item.people.map(lookup.nameOf).join(t.and)} <small>{t.points(number(item.points))}</small></dd></div>
                  ); })}
                </dl>
              </section>
            )}
            {all.records.length > 0 && (
              <section className={shell.card}>
                <h2 className={shell.label}>{t.stats.records}</h2>
                <dl className={styles.facts}>
                  {all.records.map(record => (
                    <div key={record.gameId}><dt><span aria-hidden="true">{sign(record.gameId)} </span>{lookup.gameName(record.gameId)}</dt><dd>{number(record.score)} <small>{record.people.map(lookup.nameOf).join(t.and)}, {record.play.eventId}</small></dd></div>
                  ))}
                </dl>
              </section>
            )}
            <section className={shell.card}>
              <h2 className={shell.label}>{t.stats.mostPlayed}</h2>
              <dl className={styles.facts}>
                {all.mostPlayed.slice(0, 8).map(item => (
                  <div key={item.gameId}><dt><span aria-hidden="true">{sign(item.gameId)} </span>{lookup.gameName(item.gameId)}</dt><dd>{t.stats.times(item.plays)}</dd></div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      )}
      {hidden.length > 0 && keeper && <p className={styles.hint} data-center="true">{t.stats.hiddenNote(keeper.name)}</p>}
      {editing && keeper && <button type="button" className={shell.secondary} aria-pressed={hideKeeper} onClick={() => setHideKeeper(!hideKeeper)}>{hideKeeper ? t.stats.show(keeper.name) : t.stats.hide(keeper.name)}</button>}
    </>
  );
}
