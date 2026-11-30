import { extractFields } from './extract';
import { validateExtraction } from './validate';
import type { RetryResult } from './types';

export async function extractFieldsWithRetry(text: string): Promise<RetryResult> {
  // extractFields can reject (bad/expired API key, rate limit, Anthropic 5xx, a schema-parse
  // failure, or its own "no structured output" error). A rejected first attempt is treated the
  // same as a failed validation, a transient error shouldn't short-circuit the real retry.
  let first;
  let firstIssues: string[] = [];
  try {
    first = await extractFields(text);
  } catch {
    first = null;
  }
  if (first !== null) {
    const validation = validateExtraction(first);
    if (validation.valid) {
      return { status: 'ok', result: first };
    }
    firstIssues = validation.issues;
  }

  try {
    const second = await extractFields(text, firstIssues);
    if (validateExtraction(second).valid) {
      return { status: 'retried-ok', result: second };
    }
  } catch {
    // Second attempt also failed (rejected or invalid): give up, same as a second
    // validation failure.
  }

  return { status: 'extraction-failed', result: null };
}
