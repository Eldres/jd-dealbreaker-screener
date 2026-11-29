import { extractFields } from './extract';
import { validateExtraction } from './validate';
import type { RetryResult } from './types';

export async function extractFieldsWithRetry(text: string): Promise<RetryResult> {
  const first = await extractFields(text);
  if (validateExtraction(first).valid) {
    return { status: 'ok', result: first };
  }

  const second = await extractFields(text);
  if (validateExtraction(second).valid) {
    return { status: 'retried-ok', result: second };
  }

  return { status: 'extraction-failed', result: null };
}
