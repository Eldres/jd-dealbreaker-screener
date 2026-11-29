import { describe, it, expect } from 'vitest';
import { evaluateDealbreakers } from './rules';

const base = { coreLanguage: null, salaryMin: null, salaryMax: null, statedYearsRequired: null, noAiToolsRoundStated: false, extractionConfidence: 'high' as const };

describe('evaluateDealbreakers', () => {
  it('passes stackMismatch for an allowed language', () => {
    expect(evaluateDealbreakers({ ...base, coreLanguage: 'TypeScript' }).stackMismatch).toBe('pass');
  });

  it('fails stackMismatch for a disallowed core language', () => {
    expect(evaluateDealbreakers({ ...base, coreLanguage: 'Ruby' }).stackMismatch).toBe('fail');
  });

  it('marks stackMismatch needs-review when coreLanguage is null', () => {
    expect(evaluateDealbreakers(base).stackMismatch).toBe('needs-review');
  });

  it('fails interviewFormatMismatch when an explicit no-AI-tools round is stated', () => {
    expect(evaluateDealbreakers({ ...base, noAiToolsRoundStated: true }).interviewFormatMismatch).toBe('fail');
  });

  it('passes interviewFormatMismatch when no such round is stated', () => {
    expect(evaluateDealbreakers(base).interviewFormatMismatch).toBe('pass');
  });

  it('fails salaryFloor when the stated ceiling is below $130,000', () => {
    expect(evaluateDealbreakers({ ...base, salaryMax: 125000 }).salaryFloor).toBe('fail');
  });

  it('passes salaryFloor when the stated ceiling meets or exceeds $130,000', () => {
    expect(evaluateDealbreakers({ ...base, salaryMax: 130000 }).salaryFloor).toBe('pass');
  });

  it('marks salaryFloor needs-review when no salary is stated', () => {
    expect(evaluateDealbreakers(base).salaryFloor).toBe('needs-review');
  });

  it('fails seniorityMismatch when statedYearsRequired is 10 or more', () => {
    expect(evaluateDealbreakers({ ...base, statedYearsRequired: 10 }).seniorityMismatch).toBe('fail');
  });

  it('passes seniorityMismatch for a moderate requirement', () => {
    expect(evaluateDealbreakers({ ...base, statedYearsRequired: 6 }).seniorityMismatch).toBe('pass');
  });

  it('marks seniorityMismatch needs-review when statedYearsRequired is null', () => {
    expect(evaluateDealbreakers(base).seniorityMismatch).toBe('needs-review');
  });

  it('marks every low-confidence extraction field as needs-review even if a value is present', () => {
    const result = evaluateDealbreakers({ ...base, coreLanguage: 'Ruby', extractionConfidence: 'low' });
    expect(result.stackMismatch).toBe('needs-review');
  });
});
