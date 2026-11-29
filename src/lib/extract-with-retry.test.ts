import { describe, it, expect, vi } from 'vitest';
import { extractFieldsWithRetry } from './extract-with-retry';
import * as extract from './extract';

const valid = { coreLanguage: 'TypeScript', salaryMin: 140000, salaryMax: 170000, statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high' as const };
const inconsistent = { ...valid, salaryMin: 200000, salaryMax: 100000 };

describe('extractFieldsWithRetry', () => {
  it('returns status "ok" when the first attempt validates', async () => {
    vi.spyOn(extract, 'extractFields').mockResolvedValue(valid);
    const result = await extractFieldsWithRetry('text');
    expect(result).toEqual({ status: 'ok', result: valid });
  });

  it('retries once and returns "retried-ok" when the second attempt validates', async () => {
    vi.spyOn(extract, 'extractFields').mockResolvedValueOnce(inconsistent).mockResolvedValueOnce(valid);
    const result = await extractFieldsWithRetry('text');
    expect(result).toEqual({ status: 'retried-ok', result: valid });
  });

  it('returns "extraction-failed" with a null result when both attempts fail validation', async () => {
    vi.spyOn(extract, 'extractFields').mockResolvedValue(inconsistent);
    const result = await extractFieldsWithRetry('text');
    expect(result).toEqual({ status: 'extraction-failed', result: null });
  });
});
