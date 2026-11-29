import { z } from 'zod';
import type { Env } from './types';

const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
});

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid environment configuration: missing or empty ${missing}`);
  }
  return { anthropicApiKey: result.data.ANTHROPIC_API_KEY };
}
