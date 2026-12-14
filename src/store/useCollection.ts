import { create } from 'zustand';
import { fetchCollection } from '@/services/api';
import type { Collection, DataIssue } from '@/types';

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
  collection: Collection | null;
  /** When the copy on screen was read from the backend. */
  updatedAt: string;
  loading: boolean;
  /** The last read failed. With a copy on the device the app keeps working on it. */
  error: DataIssue | null;
  /** Rows the backend could not read. */
  issues: DataIssue[];
  load: () => Promise<void>;
}

const cached = readCache();

export const useCollection = create<CollectionStore>((set, get) => ({
  collection: cached?.collection ?? null,
  updatedAt: cached?.updatedAt ?? '',
  loading: false,
  error: null,
  issues: [],
  load: async () => {
    if (get().loading) return;
    set({ loading: true });
    const response = await fetchCollection();
    if (!response.ok) {
      set({ loading: false, error: response.errors[0] ?? null });
      return;
    }
    const updatedAt = response.meta.timestamp ?? new Date().toISOString();
    set({ collection: response.data, updatedAt, loading: false, error: null, issues: response.errors });
    writeCache({ collection: response.data, updatedAt });
  },
}));
