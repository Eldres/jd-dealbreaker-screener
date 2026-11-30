import { generateText, Output } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import type { ExtractionResult } from './types';

const extractionSchema = z.object({
  coreLanguage: z.string().nullable(),
  salaryMin: z.number().nullable(),
  salaryMax: z.number().nullable(),
  statedYearsRequired: z.number().nullable(),
  noAiToolsRoundStated: z.boolean(),
  extractionConfidence: z.enum(['high', 'low']),
});

const systemPrompt = [
  'You extract structured fields from a job posting.',
  'Extract only what the text actually states. Never infer or guess.',
  'If a field is not stated, use null. For noAiToolsRoundStated, use false unless the posting explicitly states that an interview round bans AI tools.',
  'Set extractionConfidence to "high" only when every returned field was read directly from the text.',
  'Set extractionConfidence to "low" whenever you had to infer a value rather than read it directly.',
].join('\n');

export async function extractFields(text: string, priorIssues?: string[]): Promise<ExtractionResult> {
  // No text means nothing was stated: skip the billed call (the API rejects empty text blocks).
  if (text.trim() === '') {
    return {
      coreLanguage: null, salaryMin: null, salaryMax: null,
      statedYearsRequired: null, noAiToolsRoundStated: false, extractionConfidence: 'low',
    };
  }
  const prompt = priorIssues && priorIssues.length > 0
    ? `${text}\n\nYour previous attempt had these issues: ${priorIssues.join('; ')}. Correct them.`
    : text;
  const { output } = await generateText({
    model: anthropic('claude-sonnet-5-5'),
    output: Output.object({ schema: extractionSchema }),
    system: systemPrompt,
    prompt,
  });
  if (output === undefined) {
    throw new Error('Field extraction returned no structured output');
  }
  return output;
}
