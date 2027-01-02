import { useEffect, useRef } from 'react';
import { goBack, navigate } from '@/app/router';
import { useCatalog, useGames } from '@/app/useGames';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { DURATION_STEPS, MAX_PLAYERS_ASKED, activeFilters, pickRandom, type Duration, type Weight } from '@/domain/filters';
import { optionLabel, useLang, useT } from '@/i18n';
import { usePrefs } from '@/store/usePrefs';
import { MoreFilters } from './MoreFilters';
import styles from './FilterPanel.module.css';

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter(item => item !== value) : [...list, value]);
const durationLabel = (minutes: number) => (minutes < 120 ? `${minutes}′` : `${minutes / 60} h`);
const WEIGHTS: Weight[] = ['easy', 'medium', 'hard'];

/** «¿Qué jugamos?»: we are 5, we have 30 minutes, something light. The count moves with every touch. */
export function FilterPanel() {
  const t = useT();
  const lang = useLang();
  const catalog = useCatalog();
  const { shown } = useGames();
  const filters = usePrefs(state => state.filters);
  const setFilters = usePrefs(state => state.setFilters);
  const clearFilters = usePrefs(state => state.clearFilters);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') goBack(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const players = filters.players;
  const setPlayers = (next: number | null) => setFilters({ players: next === null || next < 1 ? null : Math.min(MAX_PLAYERS_ASKED, next) });
  const setDuration = (duration: Duration) => setFilters({ duration: filters.duration === duration ? null : duration });
  const pick = () => {
    const game = pickRandom(shown);
    if (game) navigate(`/game/${game.id}`, {}, { replace: true });
  };

  const yesNo = (value: boolean | null, set: (next: boolean | null) => void, label: string, icon: 'feather' | 'flame') => (
    <div className={styles.switchRow}>
      <span className={styles.switchLabel}><Icon name={icon} size={18} />{label}</span>
      <div className={styles.segments} role="group" aria-label={label}>
        {([[null, t.panel.any], [true, t.panel.yes], [false, t.panel.no]] as const).map(([option, text]) => (
          <button key={text} type="button" aria-pressed={value === option} onClick={() => set(option)}>{text}</button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={styles.backdrop} onClick={() => goBack()}>
      <section ref={panel} tabIndex={-1} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="filters-title" onClick={event => event.stopPropagation()}>
        <header className={styles.head}>
          <h2 id="filters-title">{t.whatToPlay}</h2>
          <button type="button" className={styles.close} onClick={() => goBack()} aria-label={t.panel.close}><Icon name="close" /></button>
        </header>

        <div className={styles.body}>
          <div className={styles.block}>
            <h3>{t.panel.weAre}</h3>
            <div className={styles.stepper}>
              <button type="button" onClick={() => setPlayers(players === null ? null : players - 1)} disabled={players === null} aria-label={t.panel.fewer}>−</button>
              <output className={styles.count} aria-live="polite">{players ?? '·'}</output>
              <button type="button" onClick={() => setPlayers((players ?? 0) + 1)} disabled={players === MAX_PLAYERS_ASKED} aria-label={t.panel.more}>+</button>
              <span className={styles.meeples} aria-hidden="true">
                {players === null
                  ? <span className={styles.anyPlayers}>{t.panel.anyPlayers}</span>
                  : Array.from({ length: players }, (_, index) => <Icon key={index} name="meeple" size={20} />)}
              </span>
            </div>
          </div>

          <div className={styles.block}>
            <h3><Icon name="hourglass" size={16} />{t.panel.weHave}</h3>
            <div className={styles.chips}>
              {DURATION_STEPS.map(step => (
                <button key={step} type="button" className={styles.time} aria-pressed={filters.duration === step} onClick={() => setDuration(step)}>{durationLabel(step)}</button>
              ))}
              <button type="button" className={styles.time} aria-pressed={filters.duration === 'long'} onClick={() => setDuration('long')}>{t.panel.longer}</button>
            </div>
          </div>

          <div className={styles.block}>
            <h3><Icon name="weight" size={16} />{t.panel.weight}</h3>
            <div className={styles.chips}>
              {WEIGHTS.map(weight => (
                <button key={weight} type="button" className={styles.time} aria-pressed={filters.weight === weight} onClick={() => setFilters({ weight: filters.weight === weight ? null : weight })}>{t.panel[weight]}</button>
              ))}
            </div>
          </div>

          {yesNo(filters.light, light => setFilters({ light }), t.panel.light, 'feather')}
          {yesNo(filters.intense, intense => setFilters({ intense }), t.panel.intense, 'flame')}

          <div className={styles.block}>
            <h3>{t.panel.type}</h3>
            <div className={styles.chips}>
              {catalog.options('gameType').map(option => (
                <Chip key={option.label} color={option.color} pressed={filters.types.includes(option.label)} onToggle={() => setFilters({ types: toggle(filters.types, option.label) })}>
                  {optionLabel(option, option.label, lang)}
                </Chip>
              ))}
            </div>
          </div>

          <div className={styles.block}>
            <h3>{t.panel.mode}</h3>
            <div className={styles.chips}>
              {catalog.options('playerMode').map(option => (
                <Chip key={option.label} color={option.color} pressed={filters.modes.includes(option.label)} onToggle={() => setFilters({ modes: toggle(filters.modes, option.label) })}>
                  {optionLabel(option, option.label, lang)}
                </Chip>
              ))}
            </div>
          </div>

          <MoreFilters />
        </div>

        <footer className={styles.foot}>
          <button type="button" className={styles.clear} onClick={clearFilters} disabled={activeFilters(filters) === 0}>{t.panel.clear}</button>
          <button type="button" className={styles.dice} onClick={pick} disabled={shown.length === 0} aria-label={t.pickForMe} title={t.pickForMe}><Icon name="die" size={24} /></button>
          <button type="button" className={styles.show} onClick={() => goBack()} aria-live="polite">{t.panel.show(shown.length)}</button>
        </footer>
      </section>
    </div>
  );
}
