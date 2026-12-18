import { useEffect } from 'react';
import { useT } from '@/i18n';
import { useAccess } from '@/store/useAccess';
import { useCollection } from '@/store/useCollection';
import styles from './SaveNotice.module.css';

/** The backend did not answer at all, as opposed to answering "no": said in the app's own words. */
const UNREACHED = new Set(['network_error', 'request_timeout', 'http_error', 'invalid_json', 'invalid_response', 'busy']);

/**
 * What is happening with the changes made on this device: on their way, or not saved, with a way to send them again
 * or to drop them. It sits over everything, so it is seen from the ficha and from the form too.
 */
export function SaveNotice() {
  const t = useT();
  const saves = useCollection(state => state.saves);
  const retry = useCollection(state => state.retrySaves);
  const discard = useCollection(state => state.discardSaves);
  const games = useCollection(state => state.collection?.games);
  const thrownOut = useAccess(state => state.thrownOut);
  const dismiss = useAccess(state => state.dismiss);
  const pending = saves.length > 0;

  // Closing the tab with something not sent yet asks first.
  useEffect(() => {
    if (!pending) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);

  if (thrownOut) {
    return (
      <div className={styles.notice} role="alert" data-kind="failed">
        <p>{t.edit.thrownOut}</p>
        <div className={styles.actions}><button type="button" className={styles.strong} onClick={dismiss}>{t.edit.ok}</button></div>
      </div>
    );
  }

  const failed = saves.find(save => save.state === 'failed');
  if (failed) {
    const name = failed.kind === 'game' ? games?.find(game => game.id === failed.id)?.name : undefined;
    const reason = UNREACHED.has(failed.code ?? '') ? t.edit.keyUnreachable : failed.message;
    return (
      <div className={styles.notice} role="alert" data-kind="failed">
        <p><strong>{t.edit.notSaved(saves.length)}</strong>{name ? ` · ${name}` : ''}</p>
        {reason && <p className={styles.reason}>{reason}</p>}
        <div className={styles.actions}>
          <button type="button" onClick={discard}>{t.edit.discard}</button>
          <button type="button" className={styles.strong} onClick={retry}>{t.edit.retry}</button>
        </div>
      </div>
    );
  }

  if (!pending) return null;
  return <div className={styles.notice} role="status" data-kind="saving"><span className={styles.dot} aria-hidden="true" />{t.edit.saving}</div>;
}
