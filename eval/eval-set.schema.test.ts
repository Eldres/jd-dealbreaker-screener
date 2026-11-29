import { describe, it, expect } from 'vitest';
import { EvalItemSchema } from './eval-set.schema';

describe('EvalItemSchema', () => {
  it('accepts a fully populated item', () => {
    expect(() => EvalItemSchema.parse({
      url: 'https://example.com/job',
      groundTruthFields: { coreLanguage: 'TypeScript', salaryMin: 140000, salaryMax: 170000, statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high' },
      groundTruthDealbreakers: { stackMismatch: 'pass', interviewFormatMismatch: 'pass', salaryFloor: 'pass', seniorityMismatch: 'pass' },
    })).not.toThrow();
  });

  it('rejects an item with an invalid dealbreaker flag value', () => {
    expect(() => EvalItemSchema.parse({
      url: 'https://example.com/job',
      groundTruthFields: { coreLanguage: null, salaryMin: null, salaryMax: null, statedYearsRequired: null, noAiToolsRoundStated: false, extractionConfidence: 'low' },
      groundTruthDealbreakers: { stackMismatch: 'maybe', interviewFormatMismatch: 'pass', salaryFloor: 'pass', seniorityMismatch: 'pass' },
    })).toThrow();
  });
});
