import { usePrefs } from '@/store/usePrefs';
import type { Field, Lang, Option } from '@/types';
import { en, type Dictionary } from './en';
import { es } from './es';

// The interface speaks English and rioplatense Spanish; each device remembers which. Game names are never translated.
const DICTIONARIES: Record<Lang, Dictionary> = { en, es };

export function useT(): Dictionary {
  return DICTIONARIES[usePrefs(state => state.lang)];
}

export function useLang(): Lang {
  return usePrefs(state => state.lang);
}

export function fieldLabel(field: Field, lang: Lang): string {
  return lang === 'es' && field.labelEs ? field.labelEs : field.label;
}

/** Options keep the name they have in the collection unless they carry a Spanish one. */
export function optionLabel(option: Option | undefined, fallback: string, lang: Lang): string {
  if (!option) return fallback;
  return lang === 'es' && option.labelEs ? option.labelEs : option.label;
}
