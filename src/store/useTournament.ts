import { create } from 'zustand';
import { NO_TOURNAMENT, asTournament, withRow, type GameEvent, type Person, type Play, type Result, type Seat, type Slot, type Tournament } from '@/domain/tournament';
import { again } from '@/live/again';
import { stored, store } from '@/live/kept';
import { getAction, postAction } from '@/services/api';
import type { DataIssue } from '@/types';
import { useAccess } from './useAccess';

// The tournament: people, editions and plays. It is read apart from the collection, in a request of its own, and
// opens from the copy kept on the device. A save waits for the backend's answer: the row shows once it is kept.
const CACHE_KEY = 'volkoteca:tournament:v1';
/** How old the copy on screen may be before looking at it again reads the tournament again. */
const STALE_AFTER_MS = 60_000;

type Cache = { tournament: Tournament; updatedAt: string };

/** What a save sends. A row without an id is new, and carries a number of its own so that sent twice it is added once. */
export type PersonDraft = { id?: string; name: string; color: string; color2?: string; active?: boolean; token?: string };
/** `number`: the one a new edition is asked to have, 2 for T2. */
export type EventDraft = { id?: string; number?: number; name: string; date: string; seats: Seat[]; games: Slot[]; closed?: boolean; active?: boolean; token?: string };
export type PlayDraft = { id?: string; gameId: number; date: string; eventId: string; results: Result[]; note?: string; source?: string; sheet?: string; active?: boolean; token?: string };

interface TournamentStore {
  /** null: never read on this device. */
  tournament: Tournament | null;
  updatedAt: string;
  loading: boolean;
  /** The last read failed. With a copy on the device the screens keep showing it. */
  error: DataIssue | null;
  saving: boolean;
  /** Why the last save was not kept. */
  problem: DataIssue | null;
  load: () => Promise<void>;
  /** Reads again when the copy on screen is old. */
  refresh: () => void;
  savePerson: (draft: PersonDraft) => Promise<Person | null>;
  saveEvent: (draft: EventDraft) => Promise<GameEvent | null>;
  savePlay: (draft: PlayDraft) => Promise<Play | null>;
  dismiss: () => void;
}

function readCache(): Cache | null {
  const kept = stored<Partial<Cache>>(CACHE_KEY);
  const tournament = asTournament(kept?.tournament);
  return tournament ? { tournament, updatedAt: typeof kept?.updatedAt === 'string' ? kept.updatedAt : '' } : null;
}

const cached = readCache();
// Goes up with every save the backend kept: a read that was on its way meanwhile may be older than the save.
let confirmed = 0;

export const useTournament = create<TournamentStore>((set, get) => {
  const keep = (tournament: Tournament, updatedAt = get().updatedAt) => {
    set({ tournament, updatedAt });
    store(CACHE_KEY, { tournament, updatedAt });
  };

  /** Sends a save and, when the backend kept it, puts the row it answers in its list. */
  async function save<K extends 'people' | 'events' | 'plays'>(action: string, draft: object, list: K, answered: string): Promise<Tournament[K][number] | null> {
    if (get().saving) return null;
    set({ saving: true, problem: null });
    const key = useAccess.getState().key;
    const response = await again(() => postAction<Record<string, unknown>>(action, draft, key));
    const row = response.ok && response.data ? asTournament({ ...NO_TOURNAMENT, [list]: [response.data[answered]] })?.[list][0] : undefined;
    if (row) {
      confirmed += 1;
      keep(withRow(get().tournament ?? { ...NO_TOURNAMENT, ready: true }, list, row as never));
      set({ saving: false });
      return row as Tournament[K][number];
    }
    const issue = response.errors[0] ?? { severity: 'error' as const, code: 'write_failed', message: '' };
    // The key is not the key any more: this device stops editing.
    if (issue.code === 'unauthorized' || issue.code === 'writes_closed') useAccess.getState().lock(true);
    set({ saving: false, problem: issue });
    return null;
  }

  return {
    tournament: cached?.tournament ?? null,
    updatedAt: cached?.updatedAt ?? '',
    loading: false,
    error: null,
    saving: false,
    problem: null,
    load: async () => {
      if (get().loading) return;
      set({ loading: true });
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const before = confirmed;
        const response = await getAction<unknown>('getTournament');
        const tournament = response.ok ? asTournament(response.data) : null;
        if (!tournament) {
          set({ loading: false, error: response.errors[0] ?? { severity: 'error', code: 'invalid_response', message: '' } });
          return;
        }
        // A save was kept while this read was on its way: the read may be older than it. Read again.
        if (confirmed !== before && attempt < 2) continue;
        keep(tournament, response.meta.timestamp ?? new Date().toISOString());
        set({ loading: false, error: null });
        return;
      }
    },
    refresh: () => {
      if (Date.now() - Date.parse(get().updatedAt || '1970-01-01') > STALE_AFTER_MS) void get().load();
    },
    savePerson: draft => save('savePerson', draft, 'people', 'person'),
    saveEvent: draft => save('saveEvent', draft, 'events', 'event'),
    savePlay: draft => save('savePlay', draft, 'plays', 'play'),
    dismiss: () => set({ problem: null }),
  };
});
