import { create } from 'zustand';
import { postAction } from '@/services/api';

// Anyone with the link reads the collection. Editing asks for the key, once per device: it is kept here and goes
// with every save. The backend is the one that decides; this only remembers what was typed.
const KEY = 'volkos-ludoteca:write-key';

/** Why a key did not work: it is not the key, the backend has none set, or the backend did not answer. */
export type KeyProblem = 'refused' | 'closed' | 'unreachable';

function readKey(): string {
  try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; }
}

interface AccessStore {
  /** The key this device holds, or '' when it only reads. */
  key: string;
  checking: boolean;
  problem: KeyProblem | null;
  /** The backend refused the key in the middle of a save, and it was taken off this device. */
  thrownOut: boolean;
  /** Asks the backend whether the key is the one. Only then is it kept. */
  unlock: (key: string) => Promise<boolean>;
  lock: (thrownOut?: boolean) => void;
  dismiss: () => void;
}

export const useAccess = create<AccessStore>((set, get) => ({
  key: readKey(),
  checking: false,
  problem: null,
  thrownOut: false,
  unlock: async typed => {
    const key = typed.trim();
    if (!key || get().checking) return false;
    set({ checking: true, problem: null });
    const response = await postAction<{ accepted: boolean }>('checkKey', {}, key);
    if (response.ok) {
      try { localStorage.setItem(KEY, key); } catch { /* storage unavailable: the key lasts until the tab closes */ }
      set({ key, checking: false, problem: null, thrownOut: false });
      return true;
    }
    const code = response.errors[0]?.code;
    set({ checking: false, problem: code === 'unauthorized' ? 'refused' : code === 'writes_closed' ? 'closed' : 'unreachable' });
    return false;
  },
  lock: (thrownOut = false) => {
    try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
    set({ key: '', problem: null, thrownOut });
  },
  dismiss: () => set({ thrownOut: false, problem: null }),
}));

export const useEditing = () => useAccess(state => state.key !== '');
