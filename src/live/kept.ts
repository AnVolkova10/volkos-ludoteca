// What a mini app played on several phones keeps on the device: its seat, and the name its player typed.

export function stored<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; }
}

export function store(key: string, value: unknown) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable: it lasts until the tab closes */ }
}

/** Where each mini app keeps the name typed on this device. They are read by phones that already played: they stay as they are. */
export const NAME_KEYS = { bleff: 'volkoteca:bleff:name', munchkin: 'volkoteca:munchkin:name' } as const;

/** The name typed here before, or the one typed in another mini app: the same person, most likely. */
export function keptName(own: string, others: string[] = []): string {
  for (const key of [own, ...others]) {
    const name = stored<string>(key);
    if (typeof name === 'string' && name !== '') return name;
  }
  return '';
}

/** A number nobody else will make up: what tells the backend that a request sent twice is one request. */
export function nonce(): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => letters[byte % letters.length]).join('');
}

/**
 * A number made up by this phone for one join, kept while the tab lives under `key`: sent again with it, the join is
 * the same player (see the backend).
 */
export function joinNonce(key: string): string {
  try {
    const kept = sessionStorage.getItem(key);
    if (kept) return kept;
  } catch { /* storage unavailable: a new number each time */ }
  const made = nonce();
  try { sessionStorage.setItem(key, made); } catch { /* storage unavailable */ }
  return made;
}
