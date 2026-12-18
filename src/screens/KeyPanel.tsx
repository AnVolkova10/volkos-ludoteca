import { useEffect, useRef, useState, type FormEvent } from 'react';
import { goBack, navigate } from '@/app/router';
import { Icon } from '@/components/Icon';
import { useT } from '@/i18n';
import { useAccess } from '@/store/useAccess';
import panel from './FilterPanel.module.css';
import styles from './KeyPanel.module.css';

/** The key, typed once per device. The backend says whether it is the one; only then does this device edit. */
export function KeyPanel({ gameId }: { gameId: number | null }) {
  const t = useT();
  const checking = useAccess(state => state.checking);
  const problem = useAccess(state => state.problem);
  const unlock = useAccess(state => state.unlock);
  const dismiss = useAccess(state => state.dismiss);
  const [typed, setTyped] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    dismiss();
    input.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') goBack(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dismiss]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await unlock(typed))) return;
    // Asked from a game's pencil: straight to its form, in the place of this panel.
    if (gameId !== null) navigate(`/game/${gameId}`, { panel: 'edit' }, { replace: true });
    else goBack();
  };

  const message = problem === 'refused' ? t.edit.keyRefused : problem === 'closed' ? t.edit.keyClosed : problem === 'unreachable' ? t.edit.keyUnreachable : '';

  return (
    <div className={panel.backdrop} onClick={() => goBack()}>
      <section className={panel.panel} role="dialog" aria-modal="true" aria-labelledby="key-title" onClick={event => event.stopPropagation()}>
        <header className={panel.head}>
          <h2 id="key-title">{t.edit.keyTitle}</h2>
          <button type="button" className={panel.close} onClick={() => goBack()} aria-label={t.panel.close}><Icon name="close" /></button>
        </header>
        <form className={styles.body} onSubmit={event => void submit(event)}>
          <p className={styles.help}>{t.edit.keyHelp}</p>
          <label className={styles.label} htmlFor="write-key">{t.edit.keyLabel}</label>
          <input ref={input} id="write-key" className={styles.key} type="password" autoComplete="current-password" autoCapitalize="none" spellCheck={false} value={typed} onChange={event => setTyped(event.target.value)} aria-describedby={message ? 'key-problem' : undefined} aria-invalid={problem === 'refused'} />
          <p id="key-problem" className={styles.problem} role="alert">{message}</p>
          <button type="submit" className={styles.enter} disabled={checking || typed.trim() === ''}>{checking ? t.edit.checking : t.edit.enter}</button>
        </form>
      </section>
    </div>
  );
}
