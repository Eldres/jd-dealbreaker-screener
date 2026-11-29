import type { FetchResult } from './types';

const FETCH_TIMEOUT_MS = 10_000;

export async function fetchPostingHtml(url: string): Promise<FetchResult> {
  try {
    // Signal covers both the request and the body read, so a stalled server rejects instead of hanging.
    const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status} fetching ${url}` };
    }
    return { ok: true, html: await res.text() };
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return { ok: false, error: `Timed out after ${FETCH_TIMEOUT_MS}ms fetching ${url}` };
    }
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
