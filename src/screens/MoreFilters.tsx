import { useEffect, useMemo, useState } from 'react';
import { useCatalog } from '@/app/useGames';
import { Chip } from '@/components/Chip';
import { NOT_LOADED, askable, asks, choicesOf, fold, type Choice, type FieldPick } from '@/domain/filters';
import { fieldLabel, optionLabel, useLang, useT } from '@/i18n';
import { useCollection } from '@/store/useCollection';
import { usePrefs } from '@/store/usePrefs';
import type { Field, Game } from '@/types';
import styles from './FilterPanel.module.css';

const NONE: Game[] = [];
/** From this many choices on, a field gets a box to narrow them by typing. */
const MANY = 14;
const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter(item => item !== value) : [...list, value]);
/** A number as it is typed, or null while it is not one. */
const typed = (text: string): number | null => { const value = Number(text.trim().replace(',', '.')); return text.trim() !== '' && Number.isFinite(value) ? value : null; };

/**
 * «Más filtros»: every other field of the collection, as it could be filtered in Notion. Each one is folded until it
 * is wanted, and says what was asked of it when it is closed. What a field offers comes from the collection: its
 * options, or for a text (who has the game, who made it) what is written in the games.
 */
export function MoreFilters() {
  const t = useT();
  const catalog = useCatalog();
  const games = useCollection(state => state.collection?.games) ?? NONE;
  const more = usePrefs(state => state.filters.more);
  const setFilters = usePrefs(state => state.setFilters);
  const fields = useMemo(() => askable(catalog.fields), [catalog.fields]);
  const ask = (field: Field, patch: Partial<FieldPick>) => {
    const next: FieldPick = { ...(more[field.id] ?? {}), ...patch, type: field.type };
    const rest = { ...more };
    if (asks(next)) rest[field.id] = next; else delete rest[field.id];
    setFilters({ more: rest });
  };
  if (fields.length === 0) return null;
  return (
    <div className={styles.more}>
      <h3>{t.panel.moreFilters}</h3>
      {fields.map(field => <FieldFilter key={field.id} field={field} pick={more[field.id]} games={games} ask={patch => ask(field, patch)} />)}
    </div>
  );
}

function FieldFilter({ field, pick, games, ask }: { field: Field; pick: FieldPick | undefined; games: Game[]; ask: (patch: Partial<FieldPick>) => void }) {
  const t = useT();
  const lang = useLang();
  const catalog = useCatalog();
  const [open, setOpen] = useState(() => asks(pick));
  const [narrow, setNarrow] = useState('');
  const [from, setFrom] = useState(() => (pick?.min ?? null) === null ? '' : String(pick?.min));
  const [to, setTo] = useState(() => (pick?.max ?? null) === null ? '' : String(pick?.max));
  // «Limpiar» empties what was typed too.
  const asked = asks(pick);
  useEffect(() => { if (!asked) { setFrom(''); setTo(''); } }, [asked]);

  const label = fieldLabel(field, lang);
  const byChoice = field.type === 'select' || field.type === 'multi' || field.type === 'text';
  const choices = useMemo(() => (byChoice && open ? choicesOf(games, field, catalog.options(field.optionSet)) : []), [byChoice, open, games, field, catalog]);
  const chosen = pick?.any ?? [];
  const nameOf = (choice: Choice | string): string => {
    const value = typeof choice === 'string' ? choice : choice.value;
    if (value === NOT_LOADED) return field.id === 'heldBy' ? t.panel.atHome : t.panel.notLoaded;
    const option = typeof choice === 'string' ? catalog.option(field.optionSet, value) : choice.option;
    return option?.none ? t.panel.noneFound : optionLabel(option, value, lang);
  };
  // What no game has is not offered, unless it is already chosen; what is typed narrows the rest.
  const offered = choices.filter(choice => chosen.includes(choice.value) || (choice.count > 0 && (narrow.trim() === '' || fold(nameOf(choice)).includes(fold(narrow)))));

  const said = !asked ? ''
    : chosen.length > 0 ? `${chosen.slice(0, 2).map(nameOf).join(', ')}${chosen.length > 2 ? ` +${chosen.length - 2}` : ''}`
      : pick?.flag !== undefined ? (field.type === 'link' ? (pick.flag ? t.panel.withLink : t.panel.withoutLink) : pick.flag ? t.panel.yes : t.panel.no)
        : t.panel.between(pick?.min ?? null, pick?.max ?? null);

  return (
    <details className={styles.fold} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary><span>{label}</span>{said && <span className={styles.said}>{said}</span>}</summary>
      {open && (
        <div className={styles.foldBody}>
          {(field.type === 'check' || field.type === 'link') && (
            <div className={styles.segments} role="group" aria-label={label}>
              {([[undefined, t.panel.any], [true, field.type === 'link' ? t.panel.withLink : t.panel.yes], [false, field.type === 'link' ? t.panel.withoutLink : t.panel.no]] as const).map(([option, text]) => (
                <button key={text} type="button" aria-pressed={pick?.flag === option} onClick={() => ask({ flag: option })}>{text}</button>
              ))}
            </div>
          )}
          {field.type === 'number' && (
            <div className={styles.range}>
              <label><span>{t.panel.from}</span><input type="text" inputMode="decimal" autoComplete="off" value={from} aria-label={`${label}: ${t.panel.from}`} onChange={event => { setFrom(event.target.value); ask({ min: typed(event.target.value) }); }} /></label>
              <label><span>{t.panel.to}</span><input type="text" inputMode="decimal" autoComplete="off" value={to} aria-label={`${label}: ${t.panel.to}`} onChange={event => { setTo(event.target.value); ask({ max: typed(event.target.value) }); }} /></label>
            </div>
          )}
          {byChoice && (
            <>
              {choices.length > MANY && <input className={styles.narrow} type="search" autoComplete="off" value={narrow} placeholder={t.panel.narrow} aria-label={`${label}: ${t.panel.narrow}`} onChange={event => setNarrow(event.target.value)} />}
              <div className={styles.chips}>
                {offered.map(choice => (
                  <Chip key={choice.value} color={choice.color} pressed={chosen.includes(choice.value)} onToggle={() => ask({ any: toggle(chosen, choice.value) })}>
                    {nameOf(choice)}<span className={styles.tally}>{choice.count}</span>
                  </Chip>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </details>
  );
}
