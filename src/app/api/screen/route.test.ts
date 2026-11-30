import { describe, it, expect, vi } from 'vitest';
import { POST } from './route';
import * as agent from '@/lib/agent';

function req(body: unknown) {
  return new Request('http://localhost/api/screen', { method: 'POST', body: JSON.stringify(body) });
}

describe('POST /api/screen', () => {
  it('returns 400 for a missing or non-URL string', async () => {
    const res = await POST(req({ url: 'not-a-url' }));
    expect(res.status).toBe(400);
  });

  it('returns the ScreeningReport JSON for a valid URL', async () => {
    const report = { url: 'https://example.com/job', status: 'ok' as const, fields: null, dealbreakers: null };
    vi.spyOn(agent, 'screenPosting').mockResolvedValue(report);
    const res = await POST(req({ url: 'https://example.com/job' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(report);
  });
});
