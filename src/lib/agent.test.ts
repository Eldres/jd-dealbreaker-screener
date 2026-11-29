import { describe, it, expect, vi } from 'vitest';
import { screenPosting } from './agent';
import * as fetchMod from './fetch-posting';
import * as extractText from './extract-text';
import * as retry from './extract-with-retry';
import * as rules from './rules';

describe('screenPosting', () => {
  it('returns status "fetch-failed" with null fields when the fetch fails', async () => {
    vi.spyOn(fetchMod, 'fetchPostingHtml').mockResolvedValue({ ok: false, error: '404' });
    const result = await screenPosting('https://example.com/bad');
    expect(result).toEqual({ url: 'https://example.com/bad', status: 'fetch-failed', fields: null, dealbreakers: null });
  });

  it('returns the full report with fields and dealbreakers when extraction succeeds', async () => {
    vi.spyOn(fetchMod, 'fetchPostingHtml').mockResolvedValue({ ok: true, html: '<html>job</html>' });
    vi.spyOn(extractText, 'extractReadableText').mockReturnValue('job text');
    const fields = { coreLanguage: 'TypeScript', salaryMin: 140000, salaryMax: 170000, statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high' as const };
    vi.spyOn(retry, 'extractFieldsWithRetry').mockResolvedValue({ status: 'ok', result: fields });
    const dealbreakers = { stackMismatch: 'pass' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const };
    vi.spyOn(rules, 'evaluateDealbreakers').mockReturnValue(dealbreakers);

    const result = await screenPosting('https://example.com/good');
    expect(result).toEqual({ url: 'https://example.com/good', status: 'ok', fields, dealbreakers });
  });

  it('returns status "extraction-failed" with null fields and dealbreakers when retry exhausts', async () => {
    vi.spyOn(fetchMod, 'fetchPostingHtml').mockResolvedValue({ ok: true, html: '<html>job</html>' });
    vi.spyOn(extractText, 'extractReadableText').mockReturnValue('job text');
    vi.spyOn(retry, 'extractFieldsWithRetry').mockResolvedValue({ status: 'extraction-failed', result: null });

    const result = await screenPosting('https://example.com/bad-extract');
    expect(result).toEqual({ url: 'https://example.com/bad-extract', status: 'extraction-failed', fields: null, dealbreakers: null });
  });
});
