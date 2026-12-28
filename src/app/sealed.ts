// Something published that only whoever has the key can read: sealed by scripts/seal-pawn.mjs with AES-256-GCM, the
// key travelling in the link. The file is twelve bytes of nonce followed by what was sealed.

/** Opens a sealed file with its key (base64url). Rejects when the file is not there or the key is not its own. */
export async function openSealed(url: string, key: string): Promise<unknown> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('not there');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), letter => letter.charCodeAt(0));
  const opener = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, opener, bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(plain)) as unknown;
}
