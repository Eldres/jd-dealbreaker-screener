import type { ExtractionResult, ValidationOutcome } from './types';

export function validateExtraction(result: ExtractionResult): ValidationOutcome {
  const issues: string[] = [];

  if (result.salaryMin !== null && result.salaryMax !== null && result.salaryMin > result.salaryMax) {
    issues.push(`salary minimum (${result.salaryMin}) is greater than salary maximum (${result.salaryMax})`);
  }

  if (result.statedYearsRequired !== null && (result.statedYearsRequired < 0 || result.statedYearsRequired > 40)) {
    issues.push(`stated years required (${result.statedYearsRequired}) is outside the 0-40 range`);
  }

  return { valid: issues.length === 0, issues };
}
