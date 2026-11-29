import { describe, it, expect, vi } from 'vitest';
import { fetchPostingHtml } from './fetch-posting';

describe('fetchPostingHtml', () => {
  it('returns ok:false with an error message on a non-200 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const result = await fetchPostingHtml('https://example.com/job');
    expect(result).toEqual({ ok: false, error: expect.stringContaining('404') });
  });

  it('returns ok:false with an error message when fetch rejects (network error/timeout)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network timeout')));
    const result = await fetchPostingHtml('https://example.com/job');
    expect(result).toEqual({ ok: false, error: expect.stringContaining('network timeout') });
  });

  it('returns ok:true with the HTML body on a 200 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '<html>job</html>' }));
    const result = await fetchPostingHtml('https://example.com/job');
    expect(result).toEqual({ ok: true, html: '<html>job</html>' });
  });
});
