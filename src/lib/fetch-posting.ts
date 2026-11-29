import type { FetchResult } from './types';

export async function fetchPostingHtml(url: string): Promise<FetchResult> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status} fetching ${url}` };
    }
    return { ok: true, html: await res.text() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
