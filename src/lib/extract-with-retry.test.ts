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

  it('returns "extraction-failed" with a null result when extractFields rejects both times, instead of rejecting itself', async () => {
    vi.spyOn(extract, 'extractFields').mockRejectedValue(new Error('Anthropic 429'));
    const result = await extractFieldsWithRetry('text');
    expect(result).toEqual({ status: 'extraction-failed', result: null });
  });

  it('treats a rejected first attempt as a failed validation and still retries, returning "retried-ok" when the second attempt validates', async () => {
    vi.spyOn(extract, 'extractFields')
      .mockRejectedValueOnce(new Error('transient API error'))
      .mockResolvedValueOnce(valid);
    const result = await extractFieldsWithRetry('text');
    expect(result).toEqual({ status: 'retried-ok', result: valid });
  });

  it('passes the first attempt\'s validation issues as the second argument to the retry extractFields call', async () => {
    const spy = vi.spyOn(extract, 'extractFields').mockResolvedValueOnce(inconsistent).mockResolvedValueOnce(valid);
    await extractFieldsWithRetry('text');
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[0]).toEqual(['text']);
    expect(spy.mock.calls[1][0]).toBe('text');
    expect(spy.mock.calls[1][1]).toEqual(
      expect.arrayContaining([expect.stringContaining('salary minimum')]),
    );
  });
});
