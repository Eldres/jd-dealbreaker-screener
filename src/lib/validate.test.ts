import { describe, it, expect } from 'vitest';
import { validateExtraction } from './validate';

const base = { coreLanguage: null, salaryMin: null, salaryMax: null, statedYearsRequired: null, noAiToolsRoundStated: false, extractionConfidence: 'high' as const };

describe('validateExtraction', () => {
  it('flags salaryMin greater than salaryMax as invalid', () => {
    const result = validateExtraction({ ...base, salaryMin: 200000, salaryMax: 100000 });
    expect(result.valid).toBe(false);
    expect(result.issues).toEqual(expect.arrayContaining([expect.stringContaining('salary')]));
  });

  it('flags statedYearsRequired outside 0-40 as invalid', () => {
    const result = validateExtraction({ ...base, statedYearsRequired: 200 });
    expect(result.valid).toBe(false);
  });

  it('considers a fully null, low-confidence result valid (nothing inconsistent, just unstated)', () => {
    const result = validateExtraction({ ...base, extractionConfidence: 'low' });
    expect(result.valid).toBe(true);
  });

  it('considers a consistent, fully populated result valid', () => {
    const result = validateExtraction({ ...base, coreLanguage: 'TypeScript', salaryMin: 140000, salaryMax: 170000, statedYearsRequired: 5 });
    expect(result.valid).toBe(true);
  });
});
