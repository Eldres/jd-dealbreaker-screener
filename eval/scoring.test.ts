import { describe, it, expect } from 'vitest';
import { computeFieldAccuracy, aggregateFieldAccuracy, computeDealbreakerPrecisionRecall } from './scoring';

const fields = (overrides = {}) => ({ coreLanguage: 'TypeScript', salaryMin: 140000, salaryMax: 170000, statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high' as const, ...overrides });

describe('computeFieldAccuracy', () => {
  it('marks each field correct or incorrect by exact match', () => {
    const result = computeFieldAccuracy(fields({ coreLanguage: 'Ruby' }), fields());
    expect(result.coreLanguage).toBe(false);
    expect(result.salaryMin).toBe(true);
  });
});

describe('aggregateFieldAccuracy', () => {
  it('returns the fraction correct per field across items', () => {
    const result = aggregateFieldAccuracy([
      { coreLanguage: true, salaryMin: true },
      { coreLanguage: false, salaryMin: true },
    ]);
    expect(result.coreLanguage).toBe(0.5);
    expect(result.salaryMin).toBe(1);
  });
});

describe('computeDealbreakerPrecisionRecall', () => {
  it('computes precision and recall for stackMismatch, excluding needs-review predictions', () => {
    const predicted = [
      { stackMismatch: 'fail' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const },
      { stackMismatch: 'needs-review' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const },
    ];
    const groundTruth = [
      { stackMismatch: 'fail' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const },
      { stackMismatch: 'fail' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const },
    ];
    const result = computeDealbreakerPrecisionRecall(predicted, groundTruth);
    expect(result.stackMismatch).toEqual({ precision: 1, recall: 1 });
  });

  it('returns 0 (not NaN or 1) for precision and recall when their denominators are 0', () => {
    const pass = { stackMismatch: 'pass' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const };
    const fail = { ...pass, stackMismatch: 'fail' as const };
    // No predicted fail on stackMismatch: precision denominator is 0. Ground truth has no fail: recall denominator is 0.
    const noPositives = computeDealbreakerPrecisionRecall([pass], [pass]);
    expect(noPositives.stackMismatch).toEqual({ precision: 0, recall: 0 });
    // Predicted fail but ground truth has none: precision 0 (tp=0), recall denominator 0 so recall 0.
    const onlyFalsePositive = computeDealbreakerPrecisionRecall([fail], [pass]);
    expect(onlyFalsePositive.stackMismatch).toEqual({ precision: 0, recall: 0 });
  });
});
