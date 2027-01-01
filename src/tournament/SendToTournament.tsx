import { useEffect, useState } from 'react';
import { navigate } from '@/app/router';
import { openEvent } from '@/domain/tournament';
import { useT } from '@/i18n';
import { useEditing } from '@/store/useAccess';
import { useTournament } from '@/store/useTournament';
import { handOver, sentOf, tokenOf, type Handoff } from './handoff';
import { PLAY_FORM } from './paths';

/**
 * «Add to the tournament», for a scorekeeper: it hands the game over to the form of a play, with its players and
 * what each one scored, so nobody types it again. It shows only on a phone that holds the key, and while an edition
 * is open; anyone else never sees it, and their phone asks the backend nothing.
 */
export function SendToTournament({ game, className }: { game: () => Handoff; className: string }) {
  const t = useT().tournament;
  const editing = useEditing();
  const open = useTournament(state => (state.tournament?.ready ? openEvent(state.tournament.events) !== null : false));
  const [identity] = useState(() => game().identity);
  useEffect(() => {
    if (!editing) return;
    const { tournament, load, refresh } = useTournament.getState();
    if (tournament) refresh(); else void load();
  }, [editing]);

  if (!editing || !open) return null;
  const send = () => {
    const handoff = game();
    tokenOf(handoff.identity);
    handOver(handoff);
    navigate(PLAY_FORM, { from: 'anotador' });
  };
  return <button type="button" className={className} onClick={send}>{sentOf(identity)?.playId ? t.sendAgain : t.send}</button>;
}
