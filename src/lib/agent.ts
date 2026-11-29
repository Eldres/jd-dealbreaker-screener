import { fetchPostingHtml } from './fetch-posting';
import { extractReadableText } from './extract-text';
import { extractFieldsWithRetry } from './extract-with-retry';
import { evaluateDealbreakers } from './rules';
import type { ScreeningReport } from './types';

export async function screenPosting(url: string): Promise<ScreeningReport> {
  const fetched = await fetchPostingHtml(url);
  if (!fetched.ok) {
    return { url, status: 'fetch-failed', fields: null, dealbreakers: null };
  }

  const text = extractReadableText(fetched.html);
  const retryResult = await extractFieldsWithRetry(text);
  if (retryResult.status === 'extraction-failed' || retryResult.result === null) {
    return { url, status: 'extraction-failed', fields: null, dealbreakers: null };
  }

  const dealbreakers = evaluateDealbreakers(retryResult.result);
  return { url, status: retryResult.status, fields: retryResult.result, dealbreakers };
}
