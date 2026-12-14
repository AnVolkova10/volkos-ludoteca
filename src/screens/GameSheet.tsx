import { useEffect, useRef, type CSSProperties, type ReactNode, type TouchEvent } from 'react';
import { goBack, navigate } from '@/app/router';
import { useCatalog, useGames, type Catalog } from '@/app/useGames';
import { BoxArt } from '@/components/BoxArt';
import { Chip, hueStyle } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Steps } from '@/components/Steps';
import { flagOf, listOf, numberOf, textOf } from '@/domain/filters';
import { formatNumber, minutesLabel, nameFit, playersRange, safeLink } from '@/domain/format';
import { fieldLabel, optionLabel, useLang, useT } from '@/i18n';
import type { Dictionary } from '@/i18n/en';
import { useCollection } from '@/store/useCollection';
import type { Field, Game, Lang, Related } from '@/types';
import styles from './GameSheet.module.css';

// The fields the ficha draws in a place of its own. Every other field shows in its group, by its type: a field added
// to the collection appears here without touching this file.
const PLACED = new Set(['minPlayers', 'maxPlayers', 'minutes', 'age', 'complexity', 'gameType', 'playerMode', 'light', 'intense', 'score', 'replay',
  'bestPlayers', 'playedComplete', 'manual', 'companionApp', 'companionAppName', 'eGame', 'originalName']);
const GROUP_ORDER = ['personal', 'how', 'edition', 'parts'] as const;

/** A game's ficha, over the collection. Left and right go to the neighbours in the list on screen, without the network. */
export function GameSheet({ id }: { id: number }) {
  const t = useT();
  const lang = useLang();
  const catalog = useCatalog();
  const { shown } = useGames();
  const game = useCollection(state => state.collection?.games.find(candidate => candidate.id === id));
  const allRelated = useCollection(state => state.collection?.related);
  const sheet = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const position = shown.findIndex(candidate => candidate.id === id);
  const previous = position > 0 ? shown[position - 1] : null;
  const next = position !== -1 && position < shown.length - 1 ? shown[position + 1] : null;
  const go = (target: Game | null) => { if (target) navigate(`/game/${target.id}`, {}, { replace: true }); };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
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
    if (!touch.current) return;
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
          <span className={styles.neighbours}>
            <button type="button" className={styles.round} onClick={() => go(previous)} disabled={!previous} aria-label={t.ficha.previous}><Icon name="back" size={18} /></button>
            <button type="button" className={styles.round} onClick={() => go(next)} disabled={!next} aria-label={t.ficha.next}><Icon name="next" size={18} /></button>
          </span>
        </div>

        <header className={styles.hero}>
          <span className={styles.heroBox}><BoxArt game={game} /></span>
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
        </div>

        <div className={styles.badges}>
          <span className={styles.badge} data-on={flagOf(game, 'light')}><Icon name="feather" size={16} />{t.ficha.light}</span>
          <span className={styles.badge} data-on={flagOf(game, 'intense')}><Icon name="flame" size={16} />{t.ficha.intense}</span>
          <span className={styles.badge} data-on={flagOf(game, 'eGame')}><Icon name="globe" size={16} />{t.ficha.eGame}</span>
          <span className={styles.badge} data-on={flagOf(game, 'playedComplete')}><Icon name="check" size={16} />{flagOf(game, 'playedComplete') ? t.ficha.playedComplete : t.ficha.notPlayedComplete}</span>
        </div>

        <section className={styles.section}>
          <h2>{t.ficha.groups.personal}</h2>
          <Meter label={fieldLabel(catalog.field('score') ?? fallbackField('Score'), lang)} value={numberOf(game, 'score')} max={catalog.field('score')?.max ?? 10} empty={t.ficha.notRated} lang={lang} hue="red" />
          <Meter label={fieldLabel(catalog.field('replay') ?? fallbackField('Replay'), lang)} value={numberOf(game, 'replay')} max={catalog.field('replay')?.max ?? 10} empty={t.ficha.notRated} lang={lang} hue="blue" />
          <FieldRows game={game} group="personal" catalog={catalog} lang={lang} t={t} />
        </section>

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
            : <RelatedList related={related} catalog={catalog} lang={lang} />}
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

function RelatedList({ related, catalog, lang }: { related: Related[]; catalog: Catalog; lang: Lang }) {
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
                    <span className={styles.stamp}>{optionLabel(status, item.status, lang)}</span>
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
