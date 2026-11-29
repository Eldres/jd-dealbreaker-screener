import { describe, it, expect } from 'vitest';
import { loadEnv } from './env';

describe('loadEnv', () => {
  it('throws when ANTHROPIC_API_KEY is missing', () => {
    expect(() => loadEnv({})).toThrow(/ANTHROPIC_API_KEY/);
  });

  it('returns a populated Env when present', () => {
    expect(loadEnv({ ANTHROPIC_API_KEY: 'key' })).toEqual({ anthropicApiKey: 'key' });
  });
});
