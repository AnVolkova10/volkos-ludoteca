import { useMemo } from 'react';
import { filterGames, sortGames } from '@/domain/filters';
import { useCollection } from '@/store/useCollection';
import { usePrefs } from '@/store/usePrefs';
import type { Field, Game, Option } from '@/types';

const NONE: Game[] = [];

/** The games on screen: what the search and the filters leave, in the chosen order. All of it on the device. */
export function useGames(): { total: number; shown: Game[] } {
  const games = useCollection(state => state.collection?.games) ?? NONE;
  const filters = usePrefs(state => state.filters);
  const sort = usePrefs(state => state.sort);
  return useMemo(() => ({
    total: games.filter(game => game.active).length,
    shown: sortGames(filterGames(games, filters), sort),
  }), [games, filters, sort]);
}

export interface Catalog {
  fields: Field[];
  field: (id: string) => Field | undefined;
  /** The options of a set, in their order. */
  options: (set: string) => Option[];
  option: (set: string, label: string) => Option | undefined;
}

/** Fields and options are data: what each classification offers, its colours and its order come from the collection. */
export function useCatalog(): Catalog {
  const collection = useCollection(state => state.collection);
  return useMemo(() => {
    const fields = [...(collection?.fields ?? [])].filter(field => field.active).sort((a, b) => a.order - b.order);
    const bySet = new Map<string, Option[]>();
    for (const option of collection?.options ?? []) {
      if (!option.active) continue;
      bySet.set(option.set, [...(bySet.get(option.set) ?? []), option]);
    }
    for (const list of bySet.values()) list.sort((a, b) => a.order - b.order);
    return {
      fields,
      field: id => fields.find(field => field.id === id),
      options: set => bySet.get(set) ?? [],
      option: (set, label) => bySet.get(set)?.find(option => option.label === label),
    };
  }, [collection]);
}
