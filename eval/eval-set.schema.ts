import { z } from 'zod';
import type { EvalItem } from '../src/lib/types';

// Mirrors ExtractionResult (src/lib/extract.ts extractionSchema) and DealbreakerReport/Flag (src/lib/types.ts).
// The Task 3 schema is not exported, so its shape is duplicated here. z.ZodType<EvalItem> makes tsc fail if they drift.
const flagSchema = z.enum(['pass', 'fail', 'needs-review']);

export const EvalItemSchema: z.ZodType<EvalItem> = z.object({
  url: z.string(),
  groundTruthFields: z.object({
    coreLanguage: z.string().nullable(),
    salaryMin: z.number().nullable(),
    salaryMax: z.number().nullable(),
    statedYearsRequired: z.number().nullable(),
    noAiToolsRoundStated: z.boolean(),
    extractionConfidence: z.enum(['high', 'low']),
  }),
  groundTruthDealbreakers: z.object({
    stackMismatch: flagSchema,
    interviewFormatMismatch: flagSchema,
    salaryFloor: flagSchema,
    seniorityMismatch: flagSchema,
  }),
});
