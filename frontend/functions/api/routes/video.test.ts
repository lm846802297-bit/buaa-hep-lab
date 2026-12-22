import { describe, expect, it, vi } from 'vitest';
import videoApp from './video';

const TOTAL_SIZE = 105165866;

describe('Wave 96: /api/video/earth-orbit RFC 9110 HEAD & Range route integration', () => {
  it('handles HEAD without Range as zero-byte 200 with full Content-Length without touching ASSETS', async () => {
    const fetchSpy = vi.fn();
    const res = await videoApp.request(
      'https://buaa-hep-hub.pages.dev/earth-orbit',
      { method: 'HEAD' },
      { ASSETS: { fetch: fetchSpy } } as never
    );

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('');
    expect(res.headers.get('Content-Type')).toBe('video/mp4');
    expect(res.headers.get('Content-Length')).toBe(String(TOTAL_SIZE));
    expect(res.headers.get('Accept-Ranges')).toBe('bytes');
    expect(res.headers.get('Vary')).toBe('Range');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Cache-Control')).toContain('immutable');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('handles HEAD with valid Range as zero-byte 206 with exact Content-Range and Content-Length', async () => {
    const fetchSpy = vi.fn();
    const res = await videoApp.request(
      'https://buaa-hep-hub.pages.dev/earth-orbit',
      { method: 'HEAD', headers: { Range: 'bytes=0-1023' } },
      { ASSETS: { fetch: fetchSpy } } as never
    );

    expect(res.status).toBe(206);
    expect(await res.text()).toBe('');
    expect(res.headers.get('Content-Length')).toBe('1024');
    expect(res.headers.get('Content-Range')).toBe(`bytes 0-1023/${TOTAL_SIZE}`);
    expect(res.headers.get('Accept-Ranges')).toBe('bytes');
    expect(res.headers.get('Vary')).toBe('Range');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('handles HEAD and GET with unsatisfiable Range as 416 with RFC 9110 headers', async () => {
    const fetchSpy = vi.fn();
    for (const method of ['HEAD', 'GET']) {
      const res = await videoApp.request(
        'https://buaa-hep-hub.pages.dev/earth-orbit',
        { method, headers: { Range: 'bytes=999999999-' } },
        { ASSETS: { fetch: fetchSpy } } as never
      );
      expect(res.status).toBe(416);
      expect(res.headers.get('Content-Range')).toBe(`bytes */${TOTAL_SIZE}`);
      expect(res.headers.get('Accept-Ranges')).toBe('bytes');
      expect(res.headers.get('Vary')).toBe('Range');
      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('serves GET byte-range slices from ASSETS with 206 and fails closed with 502 no-store on chunk errors', async () => {
    const payload = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    const okAssets = {
      fetch: vi.fn(async () => new Response(payload, { status: 206 }))
    };
    const okRes = await videoApp.request(
      'https://buaa-hep-hub.pages.dev/earth-orbit',
      { method: 'GET', headers: { Range: 'bytes=0-15' } },
      { ASSETS: okAssets } as never
    );
    expect(okRes.status).toBe(206);
    expect(okRes.headers.get('Content-Length')).toBe('16');
    expect(okRes.headers.get('Content-Range')).toBe(`bytes 0-15/${TOTAL_SIZE}`);
    expect(new Uint8Array(await okRes.arrayBuffer())).toEqual(payload);

    const errAssets = {
      fetch: vi.fn(async () => {
        throw new Error('Upstream chunk timeout');
      })
    };
    const errRes = await videoApp.request(
      'https://buaa-hep-hub.pages.dev/earth-orbit',
      { method: 'GET', headers: { Range: 'bytes=0-15' } },
      { ASSETS: errAssets } as never
    );
    expect(errRes.status).toBe(502);
    expect(errRes.headers.get('Cache-Control')).toBe('no-store');
  });
});
