import { create } from 'zustand';
import { postAction } from '@/services/api';

// BLEFF on this phone: which room it is in, what the backend last said about it, and what it is sending.
// The backend decides everything (apps-script/Bleff.gs): who may do what, the points, and what this phone is told.

export type Phase = 'lobby' | 'word' | 'writing' | 'reading' | 'voting' | 'reveal';
export interface Player { id: string; name: string; score: number }
export interface Entry { id: string; text: string }
/** `by` is a player's id, 'truth' for the card's definition or 'bluff' for the one the coordinator invented. */
export interface Revealed extends Entry { by: string; aside: boolean; voters: string[] }
export interface RoomView {
  code: string;
  v: number;
  now: number;
  round: number;
  phase: Phase;
  me: string;
  host: string;
  coord: string;
  variant: boolean;
  word: string;
  deadline: number;
  players: Player[];
  wrote: string[];
  voted: string[];
  mine: string;
  truth?: string;
  bluff?: string;
  reading?: Entry[];
  myVote?: string;
  canVote?: boolean;
  toVote?: number;
  /** While voting: whose turn it is ('' when everyone has voted) and the votes already cast, in the order they were. */
  turn?: string;
  ballots?: { by: string; entry: string }[];
  /** While voting: who wrote the true meaning and so does not vote. */
  aside?: string[];
  /** Only for whoever made the room: the player they are letting back in, and until when (the backend's clock). */
  readmit?: { player: string; until: number };
  result?: { isVoid: boolean; truth: string; gained: Record<string, number>; entries: Revealed[] };
}

const SESSION_KEY = 'volkoteca:bleff:v1';
const NAME_KEY = 'volkoteca:bleff:name';
const POLL_TIMEOUT_MS = 8000;
const ACT_TIMEOUT_MS = 12_000;
// Every request can be sent again without harm: the backend takes one that arrives twice as one.
const TRIES = 3;
const NO_ANSWER = new Set(['network_error', 'request_timeout', 'http_error', 'invalid_json', 'invalid_response', 'busy', 'internal_error']);

interface Session { code: string; token: string }

function stored<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; }
}
function store(key: string, value: unknown) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable: it lasts until the tab closes */ }
}

interface RoomStore {
  session: Session | null;
  name: string;
  view: RoomView | null;
  /** The backend's clock minus this phone's: the timer counts with the backend's. */
  skew: number;
  /** What is being sent right now ('' when nothing): its button waits. */
  sending: string;
  /** The code of what the backend refused last, and what it said. */
  problem: { code: string; message: string } | null;
  /** The backend has not answered the last few times. */
  silent: boolean;
  /** This phone was in a room that is no longer there, or was taken out of it. */
  out: boolean;
  create: (name: string, key: string) => Promise<boolean>;
  /** `key`: the key of the collection, when this device has it. With it, whoever made the room takes their place back. */
  join: (code: string, name: string, key?: string) => Promise<boolean>;
  act: (what: string, more?: Record<string, unknown>) => Promise<boolean>;
  poll: () => Promise<void>;
  leave: () => Promise<void>;
  /** Forgets the room on this phone without telling the backend: a link to another room was opened. */
  abandon: () => void;
  dismiss: () => void;
}

let misses = 0;
// When the room last changed or the screen was last touched: the pace of the asking depends on it (pace.ts).
let stirredAt = Date.now();
export const stir = () => { stirredAt = Date.now(); };
export const idleFor = () => Date.now() - stirredAt;

/** A number made up by this phone for one join: sent again with it, the join is the same player (see the backend). */
function joinNonce(code: string, name: string): string {
  const key = `bleff:join:${code}:${name}`;
  try {
    const kept = sessionStorage.getItem(key);
    if (kept) return kept;
  } catch { /* storage unavailable: a new number each time */ }
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => letters[byte % letters.length]).join('');
  try { sessionStorage.setItem(key, nonce); } catch { /* storage unavailable */ }
  return nonce;
}

async function send<T>(action: string, payload: unknown, key = '', timeout = ACT_TIMEOUT_MS) {
  let response = await postAction<T>(action, payload, key, timeout);
  for (let attempt = 1; attempt < TRIES && !response.ok && NO_ANSWER.has(response.errors[0]?.code ?? ''); attempt++) response = await postAction<T>(action, payload, key, timeout);
  return response;
}

export const useRoom = create<RoomStore>((set, get) => {
  // A view is taken only if it is not older than the one on screen: an answer can overtake another.
  const adopt = (view: RoomView) => {
    const current = get().view;
    if (current && current.code === view.code && view.v < current.v) return;
    if (!current || current.v !== view.v) stir();
    set({ view, skew: view.now - Date.now() });
  };
  const enter = (session: Session, view: RoomView, name: string) => {
    store(SESSION_KEY, session);
    store(NAME_KEY, name);
    misses = 0;
    stir();
    set({ session, name, view, skew: view.now - Date.now(), problem: null, out: false, silent: false });
  };
  const forget = (out: boolean) => {
    store(SESSION_KEY, null);
    set({ session: null, view: null, sending: '', out });
  };
  const refusal = (errors: { code: string; message: string }[]) => ({ code: errors[0]?.code ?? 'network_error', message: errors[0]?.message ?? '' });

  return {
    session: stored<Session>(SESSION_KEY),
    name: stored<string>(NAME_KEY) ?? '',
    view: null,
    skew: 0,
    sending: '',
    problem: null,
    silent: false,
    out: false,
    create: async (name, key) => {
      if (get().sending) return false;
      set({ sending: 'create', problem: null });
      // Making a room is not sent again by itself: a second one would be another room.
      const response = await postAction<{ token: string; view: RoomView }>('bleffCreate', { name }, key, ACT_TIMEOUT_MS);
      set({ sending: '' });
      if (!response.ok || !response.data) { set({ problem: refusal(response.errors) }); return false; }
      enter({ code: response.data.view.code, token: response.data.token }, response.data.view, name);
      return true;
    },
    join: async (code, name, key = '') => {
      if (get().sending) return false;
      set({ sending: 'join', problem: null });
      const response = await send<{ token: string; view: RoomView }>('bleffJoin', { code, name, nonce: joinNonce(code, name) }, key);
      set({ sending: '' });
      if (!response.ok || !response.data) { set({ problem: refusal(response.errors) }); return false; }
      enter({ code: response.data.view.code, token: response.data.token }, response.data.view, name);
      return true;
    },
    act: async (what, more = {}) => {
      const { session, view, sending } = get();
      if (!session || !view || sending) return false;
      set({ sending: what, problem: null });
      const response = await send<RoomView & { gone?: boolean }>('bleffAct', { code: session.code, token: session.token, act: what, round: view.round, ...more });
      if (get().session?.code !== session.code) return false;
      set({ sending: '' });
      if (!response.ok || !response.data) {
        const problem = refusal(response.errors);
        if (problem.code === 'bleff_no_room') forget(true); else set({ problem });
        return false;
      }
      if (response.data.gone) { forget(false); return true; }
      adopt(response.data);
      return true;
    },
    poll: async () => {
      const { session, view } = get();
      if (!session) return;
      const response = await postAction<RoomView & { same?: boolean }>('bleffState', { code: session.code, token: session.token, ...(view ? { v: view.v } : {}) }, '', POLL_TIMEOUT_MS);
      if (get().session?.code !== session.code) return;
      if (response.ok && response.data) {
        misses = 0;
        if (get().silent) set({ silent: false });
        if (response.data.same) set({ skew: response.data.now - Date.now() });
        else adopt(response.data);
        return;
      }
      if (response.errors[0]?.code === 'bleff_no_room') { forget(true); return; }
      misses += 1;
      if (misses >= 2 && !get().silent) set({ silent: true });
    },
    leave: async () => {
      const { session, view } = get();
      if (!session) return;
      if (view) await get().act('drop', { player: view.me });
      if (get().session?.code === session.code) forget(false);
    },
    abandon: () => forget(false),
    dismiss: () => set({ problem: null, out: false }),
  };
});
