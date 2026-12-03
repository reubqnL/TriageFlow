import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../src/api';

afterEach(() => vi.unstubAllGlobals());
describe('browser API boundary', () => {
  it('uses a relative same-origin API path and a bounded request', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{"status":"ok"}'));
    vi.stubGlobal('fetch', fetcher);
    expect(await api('/health')).toEqual({ status: 'ok' });
    expect(fetcher).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });
  it('preserves safe JSON API error messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('{"error":"Too many requests. Try again in a minute."}', { status: 429 }),
        ),
    );
    await expect(api('/runs')).rejects.toThrow('Too many requests. Try again in a minute.');
  });
  it('turns an HTML proxy failure into a clear retryable error', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response('<html>private proxy diagnostic</html>', { status: 502 })),
    );
    await expect(api('/triage')).rejects.toThrow('Request failed (502). Please try again.');
  });
  it('rejects malformed successful responses without showing raw payloads', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not JSON')));
    await expect(api('/profiles')).rejects.toThrow(
      'The server returned an invalid response. Please reload and try again.',
    );
  });
});
