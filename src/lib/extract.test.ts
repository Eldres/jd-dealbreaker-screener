import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateText } from 'ai';
import { extractFields } from './extract';

// ESM namespace exports cannot be spied on directly, so mock the module instead.
vi.mock('ai', async (importOriginal) => ({
  ...(await importOriginal<typeof import('ai')>()),
  generateText: vi.fn(),
}));

describe('extractFields', () => {
  beforeEach(() => {
    vi.mocked(generateText).mockReset();
  });

  it('returns the model-produced structured fields', async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        coreLanguage: 'Ruby', salaryMin: 120000, salaryMax: 150000,
        statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high',
      },
    } as any);
    const result = await extractFields('Senior Rails Engineer, 5+ years, $120k-$150k.');
    expect(result.coreLanguage).toBe('Ruby');
    expect(result.salaryMin).toBe(120000);
  });

  it('allows null for any field the posting does not state', async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        coreLanguage: null, salaryMin: null, salaryMax: null,
        statedYearsRequired: null, noAiToolsRoundStated: false, extractionConfidence: 'low',
      },
    } as any);
    const result = await extractFields('Join our team!');
    expect(result.coreLanguage).toBeNull();
    expect(result.extractionConfidence).toBe('low');
  });

  it('short-circuits empty or whitespace-only text without calling the model', async () => {
    const fallback = {
      coreLanguage: null, salaryMin: null, salaryMax: null,
      statedYearsRequired: null, noAiToolsRoundStated: false, extractionConfidence: 'low',
    };
    expect(await extractFields('')).toEqual(fallback);
    expect(await extractFields('   ')).toEqual(fallback);
    expect(generateText).not.toHaveBeenCalled();
  });

  it('appends prior issues to the prompt (not the system prompt) when provided, so the retry is informed by what went wrong', async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        coreLanguage: 'Ruby', salaryMin: 120000, salaryMax: 150000,
        statedYearsRequired: 5, noAiToolsRoundStated: false, extractionConfidence: 'high',
      },
    } as any);
    await extractFields('Senior Rails Engineer.', ['salary minimum (200000) is greater than salary maximum (100000)']);
    expect(generateText).toHaveBeenCalledTimes(1);
    const callArgs = vi.mocked(generateText).mock.calls[0][0] as { prompt: string; system: string };
    expect(callArgs.prompt).toContain('Senior Rails Engineer.');
    expect(callArgs.prompt).toContain('salary minimum (200000) is greater than salary maximum (100000)');
    expect(callArgs.system).not.toContain('salary minimum (200000)');
  });
});
