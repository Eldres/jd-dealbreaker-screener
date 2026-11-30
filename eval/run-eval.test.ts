import { describe, it, expect, vi } from 'vitest';
import { runEval } from './run-eval';
import * as agent from '../src/lib/agent';

describe('runEval', () => {
  it('scores screenPosting results against ground truth and writes a results file', async () => {
    const fields = { coreLanguage: 'TypeScript', salaryMin: 140000, salaryMax: 170000, statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high' as const };
    const dealbreakers = { stackMismatch: 'pass' as const, interviewFormatMismatch: 'pass' as const, salaryFloor: 'pass' as const, seniorityMismatch: 'pass' as const };
    vi.spyOn(agent, 'screenPosting').mockResolvedValue({ url: 'https://example.com/job', status: 'ok', fields, dealbreakers });

    const result = await runEval([{ url: 'https://example.com/job', groundTruthFields: fields, groundTruthDealbreakers: dealbreakers }]);
    expect(result.fieldAccuracy.coreLanguage).toBe(1);
    expect(result.dealbreakerScores.stackMismatch).toEqual({ precision: 0, recall: 0 });
  });
});
