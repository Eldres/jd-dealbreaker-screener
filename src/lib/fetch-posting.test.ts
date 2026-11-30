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

  it('returns ok:false with a timeout message when the request is aborted by the timeout signal', async () => {
    const timeoutError = new Error('The operation was aborted due to timeout');
    timeoutError.name = 'TimeoutError';
    const fetchMock = vi.fn().mockRejectedValue(timeoutError);
    vi.stubGlobal('fetch', fetchMock);
    const result = await fetchPostingHtml('https://example.com/job');
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/timed out/i) });
    // Confirms the timeout signal is actually passed to fetch, not just handled in the catch.
    expect(fetchMock.mock.calls[0][1]).toHaveProperty('signal');
  });

  it('returns ok:true with the HTML body on a 200 response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '<html>job</html>' }));
    const result = await fetchPostingHtml('https://example.com/job');
    expect(result).toEqual({ ok: true, html: '<html>job</html>' });
  });

  describe('SSRF protection', () => {
    it('rejects a localhost URL without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('http://localhost:3000/admin');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects the cloud metadata link-local address without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('http://169.254.169.254/latest/meta-data/');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects a private 10.x address without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('http://10.0.0.5/internal');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects a private 192.168.x address without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('http://192.168.1.1/internal');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects a non-http(s) scheme without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('file:///etc/passwd');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects the IPv6 loopback address without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('http://[::1]/');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects an IPv6-mapped IPv4 loopback address without calling fetch', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('http://[::ffff:127.0.0.1]/');
      expect(result.ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('still allows a public https URL through to fetch', async () => {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '<html>job</html>' });
      vi.stubGlobal('fetch', fetchMock);
      const result = await fetchPostingHtml('https://example.com/job');
      expect(result).toEqual({ ok: true, html: '<html>job</html>' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
