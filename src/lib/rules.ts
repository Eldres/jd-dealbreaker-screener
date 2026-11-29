import type { DealbreakerReport, ExtractionResult, Flag } from './types';

const ALLOWED_LANGUAGES = ['TypeScript', 'JavaScript', 'Kotlin'];
const SALARY_FLOOR = 130000;

export function evaluateDealbreakers(fields: ExtractionResult): DealbreakerReport {
  // Global override: low-confidence extraction makes every field needs-review.
  if (fields.extractionConfidence === 'low') {
    return {
      stackMismatch: 'needs-review',
      interviewFormatMismatch: 'needs-review',
      salaryFloor: 'needs-review',
      seniorityMismatch: 'needs-review',
    };
  }

  const stackMismatch: Flag =
    fields.coreLanguage === null
      ? 'needs-review'
      : ALLOWED_LANGUAGES.includes(fields.coreLanguage)
        ? 'pass'
        : 'fail';

  const interviewFormatMismatch: Flag = fields.noAiToolsRoundStated ? 'fail' : 'pass';

  const salaryFloor: Flag =
    fields.salaryMax === null
      ? 'needs-review'
      : fields.salaryMax < SALARY_FLOOR
        ? 'fail'
        : 'pass';

  const seniorityMismatch: Flag =
    fields.statedYearsRequired === null
      ? 'needs-review'
      : fields.statedYearsRequired >= 10
        ? 'fail'
        : 'pass';

  return { stackMismatch, interviewFormatMismatch, salaryFloor, seniorityMismatch };
}
