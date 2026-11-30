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

// The URL API always brackets an IPv6 hostname (e.g. "[::1]"), so strip the brackets before
// comparing against the bare literals in BLOCKED_HOSTNAMES or the ::ffff: mapped-IPv4 check.
function stripBrackets(hostname: string): string {
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

// An IPv4-mapped IPv6 address (::ffff:a.b.c.d) is still routable to that IPv4 address. Node's
// URL parser normalizes the dotted form to hex groups (e.g. "::ffff:127.0.0.1" becomes
// "::ffff:7f00:1"), so this handles both the dotted and hex representations.
function extractMappedIPv4(hostname: string): string | null {
  const match = hostname.match(/^::ffff:(.+)$/i);
  if (!match) return null;
  const rest = match[1];
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(rest)) {
    return rest;
  }
  const hexMatch = rest.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (hexMatch) {
    const high = parseInt(hexMatch[1], 16);
    const low = parseInt(hexMatch[2], 16);
    return [
      (high >> 8) & 0xff,
      high & 0xff,
      (low >> 8) & 0xff,
      low & 0xff,
    ].join('.');
  }
  return null;
}

function isBlockedUrl(parsed: URL): boolean {
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return true;
  }
  const hostname = stripBrackets(parsed.hostname.toLowerCase());
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return true;
  }
  if (isBlockedIPv4(hostname)) {
    return true;
  }
  const mappedIPv4 = extractMappedIPv4(hostname);
  return mappedIPv4 !== null && isBlockedIPv4(mappedIPv4);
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
