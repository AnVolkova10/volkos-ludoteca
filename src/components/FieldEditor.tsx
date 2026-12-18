import { useState } from 'react';
import type { Catalog } from '@/app/useGames';
import { parseNumber, stepNumber } from '@/domain/edits';
import { fold } from '@/domain/filters';
import { optionLabel } from '@/i18n';
import type { Dictionary } from '@/i18n/en';
import type { Field, Lang, Value } from '@/types';
import { Chip } from './Chip';
import styles from './FieldEditor.module.css';

// One editor per type of field. A field added to the collection gets its editor from its type, without touching this.

/** From this many options on, a list opens folded and with a search. */
const MANY = 14;

interface EditorProps {
  /** The id of the control, for its label. */
  id: string;
  field: Field;
  value: Value | undefined;
  onChange: (value: Value) => void;
  /** Says whether what is typed can be saved: a number field with letters in it cannot. */
  onValidity: (valid: boolean) => void;
  catalog: Catalog;
  lang: Lang;
  t: Dictionary;
}

export function FieldEditor(props: EditorProps) {
  const { id, field, value, onChange, t } = props;
  switch (field.type) {
    case 'check':
      return <YesNo label={field.label} value={value === true} onChange={onChange} t={t} />;
    case 'number':
      return <NumberEditor {...props} />;
    case 'select':
      return <SelectEditor {...props} />;
    case 'multi':
      return <MultiEditor {...props} />;
    default:
      return (
        <input
          id={id}
          className={styles.text}
          type={field.type === 'link' ? 'url' : 'text'}
          inputMode={field.type === 'link' ? 'url' : undefined}
          autoComplete="off"
          autoCapitalize={field.type === 'link' ? 'none' : undefined}
          spellCheck={false}
          placeholder={t.edit.empty}
          value={typeof value === 'string' ? value : ''}
          onChange={event => onChange(event.target.value)}
        />
      );
  }
}

export function YesNo({ label, value, onChange, t }: { label: string; value: boolean; onChange: (value: boolean) => void; t: Dictionary }) {
  return (
    <div className={styles.segments} role="group" aria-label={label}>
      <button type="button" aria-pressed={value} onClick={() => onChange(true)}>{t.panel.yes}</button>
      <button type="button" aria-pressed={!value} onClick={() => onChange(false)}>{t.panel.no}</button>
    </div>
  );
}

/** Empty is "not loaded", never 0: clearing the field empties the value. */
function NumberEditor({ id, field, value, onChange, onValidity, t }: EditorProps) {
  const number = typeof value === 'number' ? value : null;
  const [text, setText] = useState(number === null ? '' : String(number));
  const invalid = parseNumber(text) === undefined;
  const type = (next: string) => {
    setText(next);
    const parsed = parseNumber(next);
    onValidity(parsed !== undefined);
    if (parsed !== undefined) onChange(parsed);
  };
  const step = (direction: 1 | -1) => type(String(stepNumber(invalid ? null : number, direction, field)));
  return (
    <div>
      <div className={styles.number}>
        <button type="button" onClick={() => step(-1)} aria-label={t.edit.less}>−</button>
        <input id={id} type="text" inputMode="decimal" autoComplete="off" placeholder={t.edit.empty} value={text} aria-invalid={invalid} onChange={event => type(event.target.value)} />
        <button type="button" onClick={() => step(1)} aria-label={t.edit.more}>+</button>
      </div>
      {invalid && <p className={styles.problem}>{t.edit.notNumber}</p>}
    </div>
  );
}

function SelectEditor({ id, field, value, onChange, catalog, lang, t }: EditorProps) {
  const options = catalog.options(field.optionSet);
  const current = typeof value === 'string' ? value : '';
  return (
    <select id={id} className={styles.select} value={current} onChange={event => onChange(event.target.value === '' ? null : event.target.value)}>
      <option value="">{t.edit.empty}</option>
      {/* A value that is no longer among the options stays choosable, so opening the form never changes it. */}
      {current && !options.some(option => option.label === current) && <option value={current}>{current}</option>}
      {options.map(option => <option key={option.label} value={option.label}>{option.none ? t.ficha.none : optionLabel(option, option.label, lang)}</option>)}
    </select>
  );
}

function MultiEditor({ id, field, value, onChange, catalog, lang, t }: EditorProps) {
  const options = catalog.options(field.optionSet);
  const chosen = Array.isArray(value) ? value : [];
  const many = options.length > MANY;
  const [open, setOpen] = useState(!many);
  const [query, setQuery] = useState('');
  const none = options.find(option => option.none)?.label;

  // «There is none» and the real options exclude each other.
  const toggle = (label: string) => {
    if (chosen.includes(label)) onChange(chosen.filter(item => item !== label));
    else if (label === none) onChange([label]);
    else onChange([...chosen.filter(item => item !== none), label]);
  };

  const wanted = fold(query);
  const known = new Set(options.map(option => option.label));
  const listed = [
    ...chosen.filter(label => !known.has(label)).map(label => ({ label, labelEs: '', color: 'default', none: false })),
    ...options,
  ].filter(option => (open ? !wanted || fold(`${option.label} ${option.labelEs}`).includes(wanted) : chosen.includes(option.label)));

  return (
    <div className={styles.multi}>
      {many && (
        <div className={styles.multiHead}>
          <span>{t.edit.chosen(chosen.length)}</span>
          <button type="button" className={styles.link} aria-expanded={open} onClick={() => { setOpen(!open); setQuery(''); }}>{open ? t.edit.done : t.edit.change}</button>
        </div>
      )}
      {many && open && (
        <input id={id} className={styles.text} type="search" autoComplete="off" spellCheck={false} placeholder={t.edit.findOption} value={query} onChange={event => setQuery(event.target.value)} />
      )}
      <div className={styles.chips}>
        {listed.map(option => (
          <Chip key={option.label} color={option.color} pressed={chosen.includes(option.label)} onToggle={() => toggle(option.label)}>
            {option.none ? t.ficha.none : (lang === 'es' && option.labelEs) || option.label}
          </Chip>
        ))}
        {open && listed.length === 0 && <span className={styles.nothing}>{t.edit.noOption}</span>}
      </div>
    </div>
  );
}
