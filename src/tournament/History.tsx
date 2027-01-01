import { useEffect } from 'react';
import { navigate } from '@/app/router';
import { playsOfGame } from '@/domain/tournament';
import { useT } from '@/i18n';
import { useEditing } from '@/store/useAccess';
import { useTournament } from '@/store/useTournament';
import { useLookup } from './lookup';
import { PLAY_FORM, TOURNAMENT } from './paths';
import { PlayCard, PlayWhen } from './PlayCard';
import styles from './Tournament.module.css';

/**
 * A game's history, in its ficha: every play of it, newest first, with who won and which edition it belonged to.
 * Without a play and without the key there is nothing to show, and it takes no room.
 */
export function History({ gameId, heading }: { gameId: number; heading: string }) {
  const t = useT().tournament;
  const editing = useEditing();
  const lookup = useLookup();
  const ready = useTournament(state => state.tournament?.ready === true);
  // The tournament is read once the first ficha opens, and again when one opens after a while.
  useEffect(() => {
    const { tournament, load, refresh } = useTournament.getState();
    if (tournament) refresh(); else void load();
  }, [gameId]);

  const plays = playsOfGame(lookup.tournament.plays, gameId);
  if (plays.length === 0 && !(editing && ready)) return null;
  return (
    <section className={heading}>
      <h2>{t.history}</h2>
      <div className={styles.history}>
        {plays.length === 0 && <p className={styles.empty}>{t.historyEmpty}</p>}
        {plays.map(play => (
          <PlayCard key={play.id} play={play} lookup={lookup} head={<PlayWhen play={play} lookup={lookup} />} action={editing && ready ? <button type="button" className={styles.small} onClick={() => navigate(PLAY_FORM, { play: play.id })}>{t.correct}</button> : undefined} />
        ))}
        <div className={styles.historyActions}>
          {editing && ready && <button type="button" className={styles.small} onClick={() => navigate(PLAY_FORM, { game: String(gameId) })}>{t.newPlay}</button>}
          {plays.length > 0 && <button type="button" className={styles.small} onClick={() => navigate(TOURNAMENT)}>{t.seeTournament}</button>}
        </div>
      </div>
    </section>
  );
}
