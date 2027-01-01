import { useEffect, useRef, type CSSProperties, type ReactNode, type TouchEvent } from 'react';
import { goBack, navigate } from '@/app/router';
import { useCatalog, useGames, type Catalog } from '@/app/useGames';
import { Chip, hueStyle } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Steps } from '@/components/Steps';
import { flagOf, listOf, numberOf, textOf } from '@/domain/filters';
import { formatNumber, minutesLabel, nameFit, playersRange, safeLink } from '@/domain/format';
import { miniAppOf } from '@/domain/miniApps';
import { fieldLabel, optionLabel, useLang, useT } from '@/i18n';
import type { Dictionary } from '@/i18n/en';
import { colourOf } from '@/domain/space';
import { useEditing } from '@/store/useAccess';
import { useCollection } from '@/store/useCollection';
import { History } from '@/tournament/History';
import type { Field, Game, Lang, Related } from '@/types';
import styles from './GameSheet.module.css';

// The fields the ficha draws in a place of its own. Every other field shows in its group, by its type: a field added
// to the collection appears here without touching this file.
const PLACED = new Set(['minPlayers', 'maxPlayers', 'minutes', 'age', 'complexity', 'gameType', 'playerMode', 'light', 'intense', 'score', 'replay',
  'bestPlayers', 'playedComplete', 'manual', 'companionApp', 'companionAppName', 'eGame', 'originalName']);
const GROUP_ORDER = ['personal', 'how', 'edition', 'parts'] as const;

/**
 * A game's ficha, over the collection. Left and right go to the neighbours in the list on screen, without the network.
 * `covered`: a panel is open over it, and keys and swipes are that panel's.
 * With the key on this device, the notes, the badges and the state of each related product change with a touch.
 */
export function GameSheet({ id, covered = false }: { id: number; covered?: boolean }) {
  const t = useT();
  const lang = useLang();
  const catalog = useCatalog();
  const { shown } = useGames();
  const game = useCollection(state => state.collection?.games.find(candidate => candidate.id === id));
  const allRelated = useCollection(state => state.collection?.related);
  const saveGame = useCollection(state => state.saveGame);
  const saveRelated = useCollection(state => state.saveRelated);
  const editing = useEditing();
  const sheet = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const position = shown.findIndex(candidate => candidate.id === id);
  const previous = position > 0 ? shown[position - 1] : null;
  const next = position !== -1 && position < shown.length - 1 ? shown[position + 1] : null;
  const go = (target: Game | null) => { if (target) navigate(`/game/${target.id}`, {}, { replace: true }); };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (covered) return;
      // Arrows inside a control are that control's: they move through a list of options.
      if (event.key !== 'Escape' && event.target instanceof HTMLElement && event.target.closest('select, input, textarea')) return;
      if (event.key === 'Escape') goBack();
      if (event.key === 'ArrowLeft') go(previous);
      if (event.key === 'ArrowRight') go(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    sheet.current?.scrollTo({ top: 0 });
    sheet.current?.focus({ preventScroll: true });
  }, [id]);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, []);

  const onTouchStart = (event: TouchEvent) => { touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; };
  const onTouchEnd = (event: TouchEvent) => {
    if (!touch.current || covered) return;
    const dx = event.changedTouches[0].clientX - touch.current.x;
    const dy = event.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(dx < 0 ? next : previous);
  };

  if (!game) {
    return (
      <div className={styles.backdrop}>
        <article className={styles.sheet} role="dialog" aria-modal="true">
          <div className={styles.bar}><button type="button" className={styles.round} onClick={() => goBack()} aria-label={t.ficha.back}><Icon name="back" /></button></div>
          <p className={styles.missing}>{t.ficha.notFound}</p>
        </article>
      </div>
    );
  }

  const related = (allRelated ?? []).filter(item => item.gameId === game.id).sort((a, b) => a.order - b.order);
  const best = numberOf(game, 'bestPlayers');
  const age = textOf(game, 'age');
  const originalName = textOf(game, 'originalName');
  const manual = safeLink(textOf(game, 'manual'));
  const miniApp = miniAppOf(game.name);
  const companionValue = textOf(game, 'companionApp');
  const companion = safeLink(companionValue);
  const companionName = textOf(game, 'companionAppName');

  return (
    <div className={styles.backdrop} onClick={() => goBack()}>
      <article
        ref={sheet}
        key={game.id}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ficha-name"
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className={styles.bar}>
          <button type="button" className={styles.round} onClick={() => goBack()} aria-label={t.ficha.back}><Icon name="back" /></button>
          <span className={styles.number}>#{game.id}</span>
          {!game.active && <span className={styles.archived}>{t.edit.archived}</span>}
          <span className={styles.neighbours}>
            {/* Without the key the pencil asks for it; with it, it opens the form. */}
            <button type="button" className={styles.round} onClick={() => navigate(`/game/${game.id}`, { panel: editing ? 'edit' : 'key' })} aria-label={t.edit.edit} title={t.edit.edit}><Icon name="pencil" size={20} /></button>
            <button type="button" className={styles.round} onClick={() => go(previous)} disabled={!previous} aria-label={t.ficha.previous}><Icon name="back" size={18} /></button>
            <button type="button" className={styles.round} onClick={() => go(next)} disabled={!next} aria-label={t.ficha.next}><Icon name="next" size={18} /></button>
          </span>
        </div>

        <header className={styles.hero}>
          <span className={styles.tile} style={{ '--box': colourOf(game, 'boxColor') || 'var(--surface-2)' } as CSSProperties} aria-hidden="true">{game.emoji}</span>
          <div className={styles.heroText}>
            <h1 id="ficha-name" className={styles.name} style={{ '--fit': nameFit(game.name, 11, 0.66) } as CSSProperties}>{game.name}</h1>
            {originalName && <p className={styles.original}>{originalName}</p>}
            <div className={styles.types}>
              {listOf(game, 'gameType').map(label => {
                const option = catalog.option('gameType', label);
                return <Chip key={label} color={option?.color}>{optionLabel(option, label, lang)}</Chip>;
              })}
              {listOf(game, 'playerMode').map(label => <Chip key={label} quiet>{optionLabel(catalog.option('playerMode', label), label, lang)}</Chip>)}
            </div>
          </div>
        </header>

        {/* What the back of every box tells: how many, how long, from what age. */}
        <dl className={styles.facts}>
          <div>
            <dt><Icon name="meeple" size={22} /><span className="visually-hidden">{t.ficha.players}</span></dt>
            <dd>{playersRange(game) || '—'}{best !== null && <small>{t.ficha.best(best)}</small>}</dd>
          </div>
          <div>
            <dt><Icon name="hourglass" size={22} /><span className="visually-hidden">{t.ficha.minutes}</span></dt>
            <dd>{minutesLabel(game, lang) || '—'}</dd>
          </div>
          <div>
            <dt><Icon name="age" size={22} /><span className="visually-hidden">{t.ficha.age}</span></dt>
            <dd>{age || '—'}</dd>
          </div>
          <div>
            <dt><Icon name="weight" size={22} /><span className="visually-hidden">{t.ficha.complexity}</span></dt>
            <dd><Steps value={numberOf(game, 'complexity')} label={t.ficha.complexity} />{numberOf(game, 'complexity') !== null && <small>{formatNumber(numberOf(game, 'complexity') ?? 0, lang)} / 5</small>}</dd>
          </div>
        </dl>

        {/* The rulebook and the companion app, one touch away. */}
        <div className={styles.actions}>
          {manual
            ? <a className={styles.action} href={manual} target="_blank" rel="noopener noreferrer"><Icon name="book" size={26} /><span>{t.ficha.manual}</span></a>
            : <span className={`${styles.action} ${styles.off}`}><Icon name="book" size={26} /><span>{t.ficha.noManual}</span></span>}
          {companion
            ? <a className={styles.action} href={companion} target="_blank" rel="noopener noreferrer"><Icon name="phone" size={26} /><span>{companionName || t.ficha.companion}</span></a>
            : <span className={`${styles.action} ${styles.off}`}><Icon name="phone" size={26} /><span>{companionValue ? t.ficha.noCompanion : t.ficha.companionUnknown}</span></span>}
          {/* A game with a mini app of its own: one touch to play it with a phone each. */}
          {miniApp && <a className={`${styles.action} ${styles.wide}`} href={`#${miniApp.route}`}><Icon name={miniApp.kind === 'play' ? 'die' : 'list'} size={26} /><span>{miniApp.kind === 'play' ? t.ficha.miniApp : t.ficha.scorer}</span></a>}
        </div>

        <div className={styles.badges}>
          {([
            ['light', 'feather', t.ficha.light],
            ['intense', 'flame', t.ficha.intense],
            ['eGame', 'globe', t.ficha.eGame],
            ['playedComplete', 'check', flagOf(game, 'playedComplete') ? t.ficha.playedComplete : t.ficha.notPlayedComplete],
          ] as const).map(([field, icon, label]) => (editing
            ? <button key={field} type="button" className={styles.badge} data-on={flagOf(game, field)} aria-pressed={flagOf(game, field)} onClick={() => saveGame(game.id, { [field]: !flagOf(game, field) })}><Icon name={icon} size={16} />{label}</button>
            : <span key={field} className={styles.badge} data-on={flagOf(game, field)}><Icon name={icon} size={16} />{label}</span>))}
        </div>

        <section className={styles.section}>
          <h2>{t.ficha.groups.personal}</h2>
          {(['score', 'replay'] as const).map(field => {
            const label = fieldLabel(catalog.field(field) ?? fallbackField(field === 'score' ? 'Score' : 'Replay'), lang);
            const max = catalog.field(field)?.max ?? 10;
            const hue = field === 'score' ? 'red' : 'blue';
            return editing
              ? <Rating key={field} label={label} value={numberOf(game, field)} max={max} empty={t.ficha.notRated} hue={hue} say={t.edit.rate} clear={t.edit.unrate} onChange={value => saveGame(game.id, { [field]: value })} />
              : <Meter key={field} label={label} value={numberOf(game, field)} max={max} empty={t.ficha.notRated} lang={lang} hue={hue} />;
          })}
          <FieldRows game={game} group="personal" catalog={catalog} lang={lang} t={t} />
        </section>

        {/* Every play of this game that was loaded, in the tournament or outside it. */}
        <History gameId={game.id} heading={styles.section} />

        {GROUP_ORDER.filter(group => group !== 'personal').map(group => (
          <section key={group} className={styles.section}>
            <h2>{t.ficha.groups[group]}</h2>
            <FieldRows game={game} group={group} catalog={catalog} lang={lang} t={t} />
          </section>
        ))}

        <section className={styles.section}>
          <h2>{t.ficha.related}</h2>
          {related.length === 0
            ? <p className={styles.empty}>{game.relatedChecked ? t.ficha.relatedNone : t.ficha.relatedUnknown}</p>
            : <RelatedList related={related} catalog={catalog} lang={lang} onState={editing ? (item, status) => saveRelated(item.id, { status }) : undefined} stateLabel={t.edit.relatedState} />}
        </section>
      </article>
    </div>
  );
}

const fallbackField = (label: string): Field => ({ id: label, label, labelEs: '', type: 'number', group: '', order: 0, optionSet: '', min: null, max: null, step: null, help: '', active: true });

/** A personal note from 0 to its maximum. Without a value it says so: empty is "not rated yet", never 0. */
function Meter({ label, value, max, empty, lang, hue }: { label: string; value: number | null; max: number; empty: string; lang: Lang; hue: string }) {
  return (
    <div className={styles.meter}>
      <span className={styles.meterLabel}>{label}</span>
      <span className={styles.track} style={hueStyle(hue)} data-empty={value === null}>
        {value !== null && <span className={styles.fill} style={{ width: `${Math.max(0, Math.min(1, value / max)) * 100}%` }} />}
      </span>
      <span className={styles.meterValue}>{value === null ? empty : `${formatNumber(value, lang)} / ${max}`}</span>
    </div>
  );
}

/**
 * The same note, to change with a touch: one cell per value. Touching the value it already has does nothing, so a
 * second touch by mistake never loses it; emptying it ("not rated yet") is a button of its own.
 */
function Rating({ label, value, max, empty, hue, say, clear, onChange }: { label: string; value: number | null; max: number; empty: string; hue: string; say: (label: string, value: number) => string; clear: (label: string) => string; onChange: (value: number | null) => void }) {
  return (
    <div className={styles.rating} style={hueStyle(hue)}>
      <span className={styles.meterLabel}>{label}</span>
      <span className={styles.meterValue}>
        {value === null ? empty : `${value} / ${max}`}
        {value !== null && <button type="button" className={styles.unrate} onClick={() => onChange(null)} aria-label={clear(label)} title={clear(label)}><Icon name="close" size={14} /></button>}
      </span>
      <div className={styles.cells} role="group" aria-label={label}>
        {Array.from({ length: max + 1 }, (_, step) => (
          <button key={step} type="button" className={styles.cell} data-fill={value !== null && step <= value} aria-pressed={value === step} aria-label={say(label, step)} onClick={() => onChange(step)}>{step}</button>
        ))}
      </div>
    </div>
  );
}

function FieldRows({ game, group, catalog, lang, t }: { game: Game; group: string; catalog: Catalog; lang: Lang; t: Dictionary }) {
  const rows = catalog.fields.filter(field => field.group === group && !PLACED.has(field.id)).map(field => {
    const content = fieldContent(game, field, catalog, lang, t);
    return content === null ? null : (
      <div key={field.id} className={styles.field}>
        <dt>{fieldLabel(field, lang)}</dt>
        <dd>{content}</dd>
      </div>
    );
  });
  return <dl className={styles.fields}>{rows}</dl>;
}

/** How a field reads by its type. null: nothing to say, and the row is left out. */
function fieldContent(game: Game, field: Field, catalog: Catalog, lang: Lang, t: Dictionary): ReactNode {
  const value = game.values[field.id];
  const chip = (label: string) => {
    const option = catalog.option(field.optionSet, label);
    // "Checked, and there is none" reads as words, not as a dash.
    if (option?.none) return <span key={label} className={styles.none}>{t.ficha.none}</span>;
    return <Chip key={label} color={option?.color} quiet={!option || option.none || option.color === 'default'}>{optionLabel(option, label, lang)}</Chip>;
  };
  switch (field.type) {
    case 'multi': {
      const list = Array.isArray(value) ? value : [];
      return list.length === 0 ? <span className={styles.empty}>{t.ficha.notChecked}</span> : <span className={styles.chipList}>{list.map(chip)}</span>;
    }
    case 'select':
      return typeof value === 'string' && value ? <span className={styles.chipList}>{chip(value)}</span> : <span className={styles.empty}>{t.ficha.notChecked}</span>;
    case 'number':
      return typeof value === 'number' ? (field.id === 'year' ? String(value) : formatNumber(value, lang)) : <span className={styles.empty}>—</span>;
    case 'check':
      return value === true ? t.panel.yes : t.panel.no;
    case 'link': {
      const link = safeLink(typeof value === 'string' ? value : '');
      return link ? <a href={link} target="_blank" rel="noopener noreferrer">{link}</a> : null;
    }
    default:
      if (field.id === 'heldBy') return typeof value === 'string' && value ? value : t.ficha.atHome;
      return typeof value === 'string' && value ? value : null;
  }
}

function RelatedList({ related, catalog, lang, onState, stateLabel }: { related: Related[]; catalog: Catalog; lang: Lang; onState?: (item: Related, status: string) => void; stateLabel: (name: string) => string }) {
  const states = catalog.options('relatedStatus');
  const categories = [...new Set([...catalog.options('relatedCategory').map(option => option.label), ...related.map(item => item.category)])];
  return (
    <>
      {categories.map(category => {
        const items = related.filter(item => item.category === category);
        if (items.length === 0) return null;
        return (
          <div key={category} className={styles.relatedGroup}>
            <h3>{optionLabel(catalog.option('relatedCategory', category), category, lang)}</h3>
            <ul>
              {items.map(item => {
                const status = catalog.option('relatedStatus', item.status);
                const link = safeLink(item.link);
                return (
                  <li key={item.id} className={styles.related} style={hueStyle(status?.color ?? 'default')}>
                    <span className={styles.relatedName}>
                      {link ? <a href={link} target="_blank" rel="noopener noreferrer">{item.name}</a> : item.name}
                      {item.year !== null && <span className={styles.relatedYear}> ({item.year})</span>}
                    </span>
                    {onState ? (
                      // The stamp itself is the control: one touch opens the states.
                      <select className={`${styles.stamp} ${styles.stampSelect}`} value={item.status} aria-label={stateLabel(item.name)} onChange={event => onState(item, event.target.value)}>
                        {!states.some(option => option.label === item.status) && <option value={item.status}>{item.status}</option>}
                        {states.map(option => <option key={option.label} value={option.label}>{optionLabel(option, option.label, lang)}</option>)}
                      </select>
                    ) : <span className={styles.stamp}>{optionLabel(status, item.status, lang)}</span>}
                    {item.note && <span className={styles.relatedNote}>{item.note}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </>
  );
}
