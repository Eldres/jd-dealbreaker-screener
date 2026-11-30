import type { FetchResult } from './types';

const FETCH_TIMEOUT_MS = 10_000;

// Blocks obvious SSRF targets (cloud metadata endpoints, loopback, private ranges) before the
// real fetch ever runs. This is a hostname/IP-literal blocklist, not a DNS-resolving check: it
// does not protect against DNS rebinding (a public hostname that resolves to a private address).
const BLOCKED_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

function isBlockedIPv4(hostname: string): boolean {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const [a, b] = [Number(match[1]), Number(match[2])];
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local, covers cloud metadata (169.254.169.254)
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  return false;
}

function isBlockedUrl(parsed: URL): boolean {
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return true;
  }
  const hostname = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return true;
  }
  return isBlockedIPv4(hostname);
}

export async function fetchPostingHtml(url: string): Promise<FetchResult> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, error: `Invalid URL: ${url}` };
  }
  if (isBlockedUrl(parsed)) {
    return { ok: false, error: `Blocked URL (disallowed host or scheme): ${url}` };
  }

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
