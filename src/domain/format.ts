import type { Game, Lang } from '../types/index.ts';
import { numberOf } from './filters.ts';

// How a value reads. Empty is never shown as 0, and big real values (40.000 minutes) are written whole.

const LOCALE: Record<Lang, string> = { en: 'en-US', es: 'es-AR' };

export function formatNumber(value: number, lang: Lang): string {
  return value.toLocaleString(LOCALE[lang], { maximumFractionDigits: 2 });
}

/** "2–4", "3" when both ends match, "" when either is missing. */
export function playersRange(game: Game): string {
  const min = numberOf(game, 'minPlayers');
  const max = numberOf(game, 'maxPlayers');
  if (min === null || max === null) return '';
  return min === max ? String(min) : `${min}–${max}`;
}

export function minutesLabel(game: Game, lang: Lang): string {
  const minutes = numberOf(game, 'minutes');
  return minutes === null ? '' : `${formatNumber(minutes, lang)}′`;
}

/** Five steps for a complexity that goes by halves: each one is full, half or empty. */
export function complexitySteps(complexity: number | null): ('full' | 'half' | 'empty')[] {
  return [1, 2, 3, 4, 5].map(step => {
    if (complexity === null) return 'empty';
    return complexity >= step ? 'full' : complexity >= step - 0.5 ? 'half' : 'empty';
  });
}

/**
 * How much a name has to shrink so its longest word fits in one line of `letters` letters, down to `least`.
 * A name is never cut or changed to fit: it only gets a little smaller before a long word has to break.
 */
export function nameFit(name: string, letters: number, least = 0.74): number {
  const longest = Math.max(...name.split(/\s+/).map(word => word.length));
  return Number(Math.max(least, Math.min(1, letters / longest)).toFixed(2));
}

/** What the browser tab says on each page. The format is a proposal: see docs/TITULOS.md. */
export const SITE_NAME = "Volko's Ludoteca";
export function pageTitle(part?: string): string {
  return part ? `${part} · ${SITE_NAME}` : SITE_NAME;
}

/** A link that can be opened, or nothing: a cell with stray text must not become a link. */
export function safeLink(value: string): string {
  return /^https?:\/\//i.test(value.trim()) ? value.trim() : '';
}
