import { create } from 'zustand';
import { pollWait } from '@/bleff/pace';
import type { Counter, Gender } from '@/domain/levels';
import { postAction } from '@/services/api';

// The table of MUNCHKIN's counter on this phone: who sits at it and with what numbers, as the backend last said
// (apps-script/Table.gs). There is one table and no code: a name is all it asks.
//
// This phone's own numbers are never taken from here. They live on the phone, change at once under the finger, and
// are sent whole a moment later; what the backend says about them is only what the others see. The one exception is
// a new game, started by anyone at the table, which puts everyone back at the start.

export interface Seat { id: string; name: string; level: number; gear: number; gender: Gender }
/** `players` is empty for a phone that has not sat down: it is told only how many play (`count`). */
export interface TableView { v: number; now: number; game: number; me: string; count: number; players: Seat[] }

const SESSION_KEY = 'volkoteca:munchkin:table';
const NAME_KEY = 'volkoteca:munchkin:name';
/** The name typed for BLEFF: the same person, most likely. */
const OTHER_NAME_KEY = 'volkoteca:bleff:name';
const LOOK_TIMEOUT_MS = 8000;
const ACT_TIMEOUT_MS = 12_000;
/** Numbers are sent this long after the last touch: five quick touches are one send. */
const SEND_AFTER_MS = 350;
/** Asking more often than this gains nothing: a number at this table changes a few times a minute, and Google
 * allows so many requests a day. Six phones for two hours at this pace are about ten thousand. */
const SLOWEST_QUICK_LOOK_MS = 4000;
/** Whether the backend had a table the last time this device asked: the strip keeps its room from the first frame. */
const AVAILABLE_KEY = 'volkoteca:munchkin:table:there';

/** The seat this phone holds, and the game it last heard of: a different one means everyone started over. */
interface Session { token: string; game: number }

function stored<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; }
}
function store(key: string, value: unknown) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable: it lasts until the tab closes */ }
}

interface TableStore {
  /** Whether the backend has a table at all: null until it has answered. An older backend has none: the counter is solo. */
  available: boolean | null;
  session: Session | null;
  name: string;
  view: TableView | null;
  /** What is being sent right now ('' when nothing): its button waits. */
  sending: string;
  /** What the backend refused last. */
  problem: string;
  /** Everyone started a new game: the numbers this phone has to take, once. */
  startOver: Counter | null;
  look: () => Promise<void>;
  sit: (name: string, counter: Counter) => Promise<boolean>;
  /** This phone's numbers changed: they are sent, a moment later. */
  tell: (counter: Counter) => void;
  act: (what: 'leave' | 'drop' | 'restart', player?: string) => Promise<void>;
  /** The numbers of a new game were taken. */
  startedOver: () => void;
  dismiss: () => void;
}

// When the table last changed or the screen was last touched: the pace of the asking depends on it.
let stirredAt = Date.now();
export const stir = () => { stirredAt = Date.now(); };
/** How long to wait before asking again, or null to stop until someone touches the screen. */
export const lookWait = (): number | null => {
  const wait = pollWait(Date.now() - stirredAt);
  return wait === null ? null : Math.max(wait, SLOWEST_QUICK_LOOK_MS);
};

let toSend: Counter | null = null;
let sendTimer = 0;
let lastStamp = 0;

/** A number made up by this phone for one join: sent again with it, the join is the same player. */
function joinNonce(name: string): string {
  const key = `munchkin:join:${name}`;
  try {
    const kept = sessionStorage.getItem(key);
    if (kept) return kept;
  } catch { /* storage unavailable: a new number each time */ }
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => letters[byte % letters.length]).join('');
  try { sessionStorage.setItem(key, nonce); } catch { /* storage unavailable */ }
  return nonce;
}

export const sameNumbers = (seat: Counter, counter: Counter) => seat.level === counter.level && seat.gear === counter.gear && seat.gender === counter.gender;

export const useTable = create<TableStore>((set, get) => {
  // A view is taken only if it is not older than the one on screen: an answer can overtake another.
  const adopt = (view: TableView) => {
    const { view: current, session } = get();
    if (current && view.v < current.v) return;
    // The same table again, for the same seat: nothing to redraw, and nothing for the counter to react to.
    if (current && current.v === view.v && current.me === view.me) return;
    stir();
    if (!session) { set({ view }); return; }
    // The backend no longer knows this phone: it was taken out, or the table emptied itself overnight.
    if (view.me === '') { store(SESSION_KEY, null); toSend = null; set({ view, session: null, startOver: null }); return; }
    if (view.game !== session.game) {
      // Someone started a new game: this phone's numbers are the ones the backend says, this once.
      const mine = view.players.find(seat => seat.id === view.me);
      const next = { token: session.token, game: view.game };
      store(SESSION_KEY, next);
      toSend = null;
      set({ view, session: next, startOver: mine ? { level: mine.level, gear: mine.gear, gender: mine.gender } : null });
      return;
    }
    set({ view });
  };

  const send = async () => {
    const { session } = get();
    const counter = toSend;
    toSend = null;
    if (!session || !counter) return;
    // A count that only grows, even across a reload: a send that arrives late cannot undo a newer one.
    lastStamp = Math.max(Date.now(), lastStamp + 1);
    const response = await postAction<TableView>('tableSet', { token: session.token, game: session.game, stamp: lastStamp, ...counter }, '', ACT_TIMEOUT_MS);
    if (response.ok && response.data) adopt(response.data);
  };

  return {
    available: stored<boolean>(AVAILABLE_KEY),
    session: stored<Session>(SESSION_KEY),
    name: stored<string>(NAME_KEY) ?? stored<string>(OTHER_NAME_KEY) ?? '',
    view: null,
    sending: '',
    problem: '',
    startOver: null,
    look: async () => {
      const { session, view } = get();
      const response = await postAction<TableView & { same?: boolean }>('tableState', { ...(session ? { token: session.token } : {}), ...(view ? { v: view.v, me: view.me } : {}) }, '', LOOK_TIMEOUT_MS);
      if (response.ok && response.data) {
        if (get().available !== true) { store(AVAILABLE_KEY, true); set({ available: true }); }
        if (!response.data.same) adopt(response.data);
        return;
      }
      // A backend from before the table existed says it does not know the action: there is no table to show.
      if (response.errors[0]?.code === 'unsupported_action') { store(AVAILABLE_KEY, false); set({ available: false }); }
    },
    sit: async (name, counter) => {
      if (get().sending) return false;
      set({ sending: 'sit', problem: '' });
      const response = await postAction<{ token: string; view: TableView; back?: boolean }>('tableJoin', { name, nonce: joinNonce(name), ...counter }, '', ACT_TIMEOUT_MS);
      set({ sending: '' });
      if (!response.ok || !response.data) { set({ problem: response.errors[0]?.code ?? 'network_error' }); return false; }
      const session = { token: response.data.token, game: response.data.view.game };
      store(SESSION_KEY, session);
      store(NAME_KEY, name);
      stir();
      // A name that was already at the table: this phone took that seat, and its numbers are the seat's.
      const mine = response.data.back ? response.data.view.players.find(seat => seat.id === response.data?.view.me) : undefined;
      store(AVAILABLE_KEY, true);
      set({ session, name, view: response.data.view, available: true, problem: '', startOver: mine ? { level: mine.level, gear: mine.gear, gender: mine.gender } : null });
      return true;
    },
    tell: counter => {
      if (!get().session) return;
      toSend = counter;
      window.clearTimeout(sendTimer);
      sendTimer = window.setTimeout(() => { void send(); }, SEND_AFTER_MS);
    },
    act: async (what, player) => {
      const { session, sending } = get();
      if (!session || sending) return;
      set({ sending: what });
      const response = await postAction<TableView>('tableAct', { token: session.token, act: what, game: session.game, ...(player ? { player } : {}) }, '', ACT_TIMEOUT_MS);
      set({ sending: '' });
      if (response.ok && response.data) adopt(response.data);
    },
    startedOver: () => set({ startOver: null }),
    dismiss: () => set({ problem: '' }),
  };
});
