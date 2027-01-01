import { formatNumber } from '@/domain/format';
import { gamesOfEvent, standings, type GameEvent } from '@/domain/tournament';
import { useLang, useT } from '@/i18n';
import { Dot } from './Dot';
import type { Lookup } from './lookup';
import styles from './Tournament.module.css';

/** An edition's table: everyone in it from the most points to the fewest, with what each game gave them. */
export function Standings({ event, lookup }: { event: GameEvent; lookup: Lookup }) {
  const t = useT().tournament;
  const lang = useLang();
  const rows = standings(event, lookup.tournament.plays);
  const games = gamesOfEvent(event, lookup.tournament.plays);
  const started = rows.some(row => row.played > 0);
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.rank}><span className="visually-hidden">#</span></th>
            <th scope="col" className={styles.whoHead}>{t.player}</th>
            {games.map(id => <th key={id} scope="col" title={lookup.gameName(id)}><span aria-hidden="true">{lookup.game(id)?.emoji || '🎲'}</span><span className="visually-hidden">{lookup.gameName(id)}</span></th>)}
            <th scope="col" className={styles.totalHead}>{t.total}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.person} data-first={started && row.rank === 1}>
              <td className={styles.rank}>{started ? row.rank : ''}</td>
              <th scope="row" className={styles.whoCell}><Dot color={lookup.colorOf(row.person, event)} /><span>{lookup.nameOf(row.person)}</span></th>
              {games.map(id => <td key={id}>{row.byGame[id] === undefined ? <span className={styles.none}>·</span> : formatNumber(row.byGame[id], lang)}</td>)}
              <td className={styles.totalCell}>{formatNumber(row.total, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
