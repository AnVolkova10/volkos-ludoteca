import { isLayout } from '@/domain/space';
import type { ApiResponse, Collection, DataIssue } from '@/types';

// One request brings the whole collection. Apps Script is slow on every call, so the app never asks per screen.
const REQUEST_TIMEOUT_MS = 30_000;
// A save takes 2 to 4 seconds. One that has not answered in 15 is not going to: it is given up and sent again.
const SAVE_TIMEOUT_MS = 15_000;
const EMPTY: Collection = { fields: [], options: [], games: [], related: [] };

// `npm run dev:local` sets VITE_LOCAL_BACKEND: the local backend, whatever .env says.
const configured = import.meta.env.VITE_LOCAL_BACKEND === '1' ? '' : (import.meta.env.VITE_APPS_SCRIPT_URL ?? '').trim();

/** True when the collection comes from the backend on this computer, so a failure is fixed with a command. */
export const usesLocalBackend = configured === '';

function backendUrl(action?: string): string {
  // Nothing configured: the dev server passes /exec on to the local backend.
  const url = new URL(configured || '/exec', window.location.href);
  if (action) url.searchParams.set('action', action);
  return url.toString();
}

const failure = (code: string, message: string): ApiResponse<Collection> => ({
  ok: false,
  data: EMPTY,
  errors: [{ severity: 'error', code, message }],
  meta: { action: 'getBootstrap', timestamp: new Date().toISOString() },
});

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isIssue = (value: unknown): value is DataIssue =>
  isRecord(value) && (value.severity === 'error' || value.severity === 'warning') && typeof value.code === 'string' && typeof value.message === 'string';

function asCollection(data: unknown): Collection | null {
  if (!isRecord(data)) return null;
  const { fields, options, games, related, layout } = data;
  return Array.isArray(fields) && Array.isArray(options) && Array.isArray(games) && Array.isArray(related)
    ? { fields, options, games, related, layout: isLayout(layout) ? layout : null } as Collection
    : null;
}

export async function fetchCollection(): Promise<ApiResponse<Collection>> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(backendUrl('getBootstrap'), { signal: controller.signal });
    if (!response.ok) return failure('http_error', `The backend answered ${response.status}.`);
    let parsed: unknown;
    try { parsed = JSON.parse(await response.text()); } catch { return failure('invalid_json', 'The backend did not answer JSON.'); }
    if (!isRecord(parsed) || typeof parsed.ok !== 'boolean') return failure('invalid_response', 'The backend answered something else.');
    const errors = Array.isArray(parsed.errors) ? parsed.errors.filter(isIssue) : [];
    const collection = asCollection(parsed.data);
    if (!parsed.ok || !collection) return { ...failure('refused', 'The backend refused the request.'), errors: errors.length > 0 ? errors : failure('refused', 'The backend refused the request.').errors };
    return { ok: true, data: collection, errors, meta: { action: 'getBootstrap', timestamp: isRecord(parsed.meta) && typeof parsed.meta.timestamp === 'string' ? parsed.meta.timestamp : undefined } };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'AbortError';
    return failure(timedOut ? 'request_timeout' : 'network_error', timedOut ? 'The backend took too long.' : 'Could not reach the backend.');
  } finally {
    window.clearTimeout(timeout);
  }
}

const refused = <TData>(action: string, code: string, message: string): ApiResponse<TData | null> => ({
  ok: false,
  data: null,
  errors: [{ severity: 'error', code, message }],
  meta: { action, timestamp: new Date().toISOString() },
});

/** One request to the backend and what it answered, or why there was no answer. */
async function exchange<TData>(action: string, url: string, init: RequestInit, timeoutMs: number): Promise<ApiResponse<TData | null>> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) return refused(action, 'http_error', `The backend answered ${response.status}.`);
    let parsed: unknown;
    try { parsed = JSON.parse(await response.text()); } catch { return refused(action, 'invalid_json', 'The backend did not answer JSON.'); }
    if (!isRecord(parsed) || typeof parsed.ok !== 'boolean') return refused(action, 'invalid_response', 'The backend answered something else.');
    const errors = Array.isArray(parsed.errors) ? parsed.errors.filter(isIssue) : [];
    if (!parsed.ok || !isRecord(parsed.data)) return { ...refused<TData>(action, 'refused', 'The backend refused the request.'), ...(errors.length > 0 ? { errors } : {}) };
    return { ok: true, data: parsed.data as TData, errors, meta: { action, timestamp: isRecord(parsed.meta) && typeof parsed.meta.timestamp === 'string' ? parsed.meta.timestamp : undefined } };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'AbortError';
    return refused(action, timedOut ? 'request_timeout' : 'network_error', timedOut ? 'The backend took too long.' : 'Could not reach the backend.');
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * A save. The body goes as plain text, so the browser sends it without asking the backend first (Apps Script cannot
 * answer that question), and the key travels in the body, never in the address.
 */
export function postAction<TData>(action: string, payload: unknown, key: string, timeoutMs = SAVE_TIMEOUT_MS): Promise<ApiResponse<TData | null>> {
  return exchange<TData>(action, backendUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, payload, key }) }, timeoutMs);
}

/** A read of something that is not the collection: it needs no key, and the caller knows the shape of what comes back. */
export function getAction<TData>(action: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<ApiResponse<TData | null>> {
  return exchange<TData>(action, backendUrl(action), {}, timeoutMs);
}
