import { create } from 'zustand';
import { changedOnly, enqueue, overlay, retriesAlone, withGame, withRelated, type GameChanges, type PendingSave, type RelatedChanges } from '@/domain/edits';
import { sameLayout } from '@/domain/space';
import { fetchCollection, postAction } from '@/services/api';
import type { Collection, DataIssue, Game, Layout, Related } from '@/types';
import { useAccess } from './useAccess';

// The collection opens from the copy kept on the device and is brought up to date behind it.
// v1: the first shape. A change of shape gets a new key, and the old copy is dropped.
const CACHE_KEY = 'volkos-ludoteca:collection:v1';

type Cache = { collection: Collection; updatedAt: string };

function readCache(): Cache | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    const { collection, updatedAt } = parsed as Partial<Cache>;
    if (!collection || !Array.isArray(collection.games) || !Array.isArray(collection.fields) || !Array.isArray(collection.options) || !Array.isArray(collection.related)) return null;
    return { collection, updatedAt: typeof updatedAt === 'string' ? updatedAt : '' };
  } catch {
    return null;
  }
}

function writeCache(cache: Cache) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch { /* storage full or unavailable */ }
}

interface CollectionStore {
  /** What is on screen: the backend's last answer with the changes not confirmed yet laid over it. */
  collection: Collection | null;
  /** When the copy on screen was read from the backend. */
  updatedAt: string;
  loading: boolean;
  /** The last read failed. With a copy on the device the app keeps working on it. */
  error: DataIssue | null;
  /** Rows the backend could not read. */
  issues: DataIssue[];
  /** Changes made on this device that the backend has not confirmed: waiting, on their way, or refused. */
  saves: PendingSave[];
  load: () => Promise<void>;
  /** The change shows at once and is sent behind. Values that did not change are not sent. */
  saveGame: (id: number, changes: GameChanges) => void;
  saveRelated: (id: number, changes: RelatedChanges) => void;
  /** Where every box of the 3D library stands, whole, in one request. */
  saveLayout: (layout: Layout) => void;
  /** Sends again what was refused, and what waited behind it. */
  retrySaves: () => void;
  /** Drops what was not sent: the screen goes back to what the backend has. */
  discardSaves: () => void;
}

const cached = readCache();

// What the backend last answered, without the pending changes. `collection` in the store is this plus them.
let server: Collection | null = cached?.collection ?? null;
/** The pause before a save that got no answer is sent again. */
const RETRY_AFTER_MS = 1500;
let nextKey = 1;
let pumping = false;
// Goes up with every confirmed save: a read that was on its way meanwhile may be older than the save.
let confirmed = 0;

export const useCollection = create<CollectionStore>((set, get) => {
  const show = () => {
    const collection = server ? overlay(server, get().saves) : null;
    set({ collection });
    if (collection) writeCache({ collection, updatedAt: get().updatedAt });
  };
  const patch = (key: number, change: Partial<PendingSave>) => set({ saves: get().saves.map(save => (save.key === key ? { ...save, ...change } as PendingSave : save)) });

  // One save at a time, in the order they were made. A refused one stops the line until it is retried or dropped.
  const pump = async () => {
    if (pumping) return;
    pumping = true;
    try {
      for (;;) {
        const { saves } = get();
        if (saves.some(save => save.state === 'failed')) return;
        const next = saves.find(save => save.state === 'waiting');
        if (!next || !server) return;
        patch(next.key, { state: 'sending', code: undefined, message: undefined });
        const key = useAccess.getState().key;
        type Saved = { game?: Game; related?: Related; layout?: Layout | null };
        const send = () => (next.kind === 'game' ? postAction<Saved>('updateGame', { id: next.id, changes: next.changes }, key)
          : next.kind === 'related' ? postAction<Saved>('updateRelated', { id: next.id, changes: next.changes }, key)
          : postAction<Saved>('saveLayout', next.changes, key));
        let response = await send();
        // Apps Script goes silent now and then. A save that got no answer goes once more by itself before it is
        // shown as not saved: sent twice, it leaves the same values.
        if (!response.ok && retriesAlone(response.errors[0]?.code, 1)) {
          await new Promise(done => window.setTimeout(done, RETRY_AFTER_MS));
          response = await send();
        }
        if (response.ok && response.data && server) {
          if (response.data.game) server = withGame(server, response.data.game);
          if (response.data.related) server = withRelated(server, response.data.related);
          if (next.kind === 'layout') server = { ...server, layout: response.data.layout ?? next.changes };
          confirmed += 1;
          set({ saves: get().saves.filter(save => save.key !== next.key) });
          show();
          continue;
        }
        const issue = response.errors[0];
        if (issue?.code === 'unauthorized' || issue?.code === 'writes_closed') {
          // The key is not the key any more: this device stops editing, and what it had not sent is dropped.
          useAccess.getState().lock(true);
          set({ saves: [] });
          show();
          return;
        }
        patch(next.key, { state: 'failed', code: issue?.code ?? 'write_failed', message: issue?.message ?? '' });
      }
    } finally {
      pumping = false;
    }
  };

  return {
    collection: server,
    updatedAt: cached?.updatedAt ?? '',
    loading: false,
    error: null,
    issues: [],
    saves: [],
    load: async () => {
      if (get().loading) return;
      set({ loading: true });
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const before = confirmed;
        const response = await fetchCollection();
        if (!response.ok) {
          set({ loading: false, error: response.errors[0] ?? null });
          return;
        }
        // A save was confirmed while this read was on its way: the read may be older than it. Read again.
        if (confirmed !== before && attempt < 2) continue;
        server = response.data;
        set({ updatedAt: response.meta.timestamp ?? new Date().toISOString(), loading: false, error: null, issues: response.errors });
        show();
        return;
      }
    },
    saveGame: (id, changes) => {
      const game = get().collection?.games.find(candidate => candidate.id === id);
      if (!game) return;
      const real = changedOnly(game, changes);
      if (Object.keys(real).length === 0) return;
      set({ saves: enqueue(get().saves, 'game', id, real, nextKey++) });
      show();
      void pump();
    },
    saveRelated: (id, changes) => {
      const item = get().collection?.related.find(candidate => candidate.id === id);
      if (!item) return;
      const real = Object.fromEntries(Object.entries(changes).filter(([key, value]) => item[key as keyof Related] !== value)) as RelatedChanges;
      if (Object.keys(real).length === 0) return;
      set({ saves: enqueue(get().saves, 'related', id, real, nextKey++) });
      show();
      void pump();
    },
    saveLayout: layout => {
      const collection = get().collection;
      if (!collection || sameLayout(collection.layout, layout)) return;
      set({ saves: enqueue(get().saves, 'layout', 0, layout, nextKey++) });
      show();
      void pump();
    },
    retrySaves: () => {
      set({ saves: get().saves.map(save => (save.state === 'failed' ? { ...save, state: 'waiting' } as PendingSave : save)) });
      void pump();
    },
    discardSaves: () => {
      set({ saves: get().saves.filter(save => save.state === 'sending') });
      show();
    },
  };
});
