import { useEffect, useRef, useState } from 'react';
import { goBack } from '@/app/router';
import { useCatalog } from '@/app/useGames';
import { FieldEditor } from '@/components/FieldEditor';
import { Icon } from '@/components/Icon';
import { changedOnly, valueOf, type GameChanges } from '@/domain/edits';
import { fieldLabel, useLang, useT } from '@/i18n';
import { useAccess } from '@/store/useAccess';
import { useCollection } from '@/store/useCollection';
import type { Value } from '@/types';
import panel from './FilterPanel.module.css';
import styles from './GameForm.module.css';

const GROUPS = ['play', 'personal', 'links', 'how', 'edition', 'parts', 'box'] as const;
type Group = (typeof GROUPS)[number];

/** Every field of a game, each with the editor of its type. Saving sends only what changed. */
export function GameForm({ id }: { id: number }) {
  const t = useT();
  const lang = useLang();
  const catalog = useCatalog();
  const game = useCollection(state => state.collection?.games.find(candidate => candidate.id === id));
  const saveGame = useCollection(state => state.saveGame);
  const lock = useAccess(state => state.lock);
  // What was touched in this form, over the game as it is: a quick change made meanwhile is not lost.
  const [draft, setDraft] = useState<GameChanges>({});
  const [invalid, setInvalid] = useState<string[]>([]);
  const dialog = useRef<HTMLElement>(null);

  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') goBack(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!game) return null;

  const current = (key: string): Value | undefined => (key in draft ? draft[key] : valueOf(game, key));
  const change = (key: string) => (value: Value) => setDraft(before => ({ ...before, [key]: value }));
  const validity = (key: string) => (valid: boolean) => setInvalid(before => (valid ? before.filter(item => item !== key) : before.includes(key) ? before : [...before, key]));
  const name = current('name');
  const changes = changedOnly(game, draft);
  const count = Object.keys(changes).length;
  const blocked = invalid.length > 0 || (typeof name === 'string' && name.trim() === '');

  const save = () => { saveGame(id, changes); goBack(); };
  const groups = [...GROUPS, ...new Set(catalog.fields.map(field => field.group).filter(group => !(GROUPS as readonly string[]).includes(group)))];

  return (
    <div className={panel.backdrop} onClick={() => goBack()}>
      <section ref={dialog} tabIndex={-1} className={`${panel.panel} ${styles.form}`} role="dialog" aria-modal="true" aria-labelledby="form-title" onClick={event => event.stopPropagation()}>
        <header className={panel.head}>
          <h2 id="form-title">{t.edit.edit} <span className={styles.number}>#{game.id}</span></h2>
          <button type="button" className={panel.close} onClick={() => goBack()} aria-label={t.edit.cancel}><Icon name="close" /></button>
        </header>

        <div className={panel.body}>
          <div className={panel.block}>
            <h3>{t.edit.game}</h3>
            <div className={styles.fields}>
              <div className={styles.field}>
                <label htmlFor="edit-name">{t.edit.name}</label>
                <input id="edit-name" className={styles.text} type="text" autoComplete="off" spellCheck={false} value={typeof name === 'string' ? name : ''} onChange={event => change('name')(event.target.value)} />
              </div>
              <div className={styles.field}>
                <label htmlFor="edit-emoji">{t.edit.emoji}</label>
                <input id="edit-emoji" className={`${styles.text} ${styles.emoji}`} type="text" autoComplete="off" value={typeof current('emoji') === 'string' ? String(current('emoji')) : ''} onChange={event => change('emoji')(event.target.value)} />
              </div>
            </div>
          </div>

          {groups.map(group => {
            const fields = catalog.fields.filter(field => field.group === group);
            if (fields.length === 0) return null;
            return (
              <div key={group} className={panel.block}>
                <h3>{(t.ficha.groups as Record<string, string>)[group as Group] ?? group}</h3>
                <div className={styles.fields}>
                  {fields.map(field => (
                    <div key={field.id} className={styles.field}>
                      <label htmlFor={`edit-${field.id}`}>{fieldLabel(field, lang)}</label>
                      <FieldEditor id={`edit-${field.id}`} field={field} value={current(field.id)} onChange={change(field.id)} onValidity={validity(field.id)} catalog={catalog} lang={lang} t={t} />
                      {field.help && <p className={styles.help}>{field.help}</p>}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className={styles.danger}>
            <button type="button" className={styles.quiet} onClick={() => { saveGame(id, { active: !game.active }); goBack(); }}>
              <Icon name="archive" size={18} />{game.active ? t.edit.archive : t.edit.restore}
            </button>
            {game.active && <p className={styles.help}>{t.edit.archiveHelp}</p>}
            <button type="button" className={styles.quiet} onClick={() => { lock(); goBack(); }}>{t.edit.forget}</button>
          </div>
        </div>

        <footer className={panel.foot}>
          <button type="button" className={panel.clear} onClick={() => goBack()}>{t.edit.cancel}</button>
          <button type="button" className={panel.show} onClick={save} disabled={count === 0 || blocked}>{t.edit.save(count)}</button>
        </footer>
      </section>
    </div>
  );
}
