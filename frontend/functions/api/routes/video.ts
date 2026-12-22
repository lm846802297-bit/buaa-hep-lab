import { Hono } from 'hono';
import { Env } from '../types';
import { fetchWithTimeout, parseHttpByteRange } from '../utils/params';

const app = new Hono<{ Bindings: Env }>();

const TOTAL_SIZE = 105165866;
const MAX_RANGE_BYTES = 5 * 1024 * 1024;
const DEFAULT_NO_RANGE_BYTES = 2 * 1024 * 1024;
const VIDEO_CHUNK_TIMEOUT_MS = 15000;
const CHUNKS = [
  { index: 0, path: '/assets/forecast/raw/earth-orbit-part-00.bin', start: 0, end: 20971519, size: 20971520 },
  { index: 1, path: '/assets/forecast/raw/earth-orbit-part-01.bin', start: 20971520, end: 41943039, size: 20971520 },
  { index: 2, path: '/assets/forecast/raw/earth-orbit-part-02.bin', start: 41943040, end: 62914559, size: 20971520 },
  { index: 3, path: '/assets/forecast/raw/earth-orbit-part-03.bin', start: 62914560, end: 83886079, size: 20971520 },
  { index: 4, path: '/assets/forecast/raw/earth-orbit-part-04.bin', start: 83886080, end: 104857599, size: 20971520 },
  { index: 5, path: '/assets/forecast/raw/earth-orbit-part-05.bin', start: 104857600, end: 105165865, size: 308266 }
];

function buildRangeNotSatisfiableResponse(): Response {
  return new Response(null, {
    status: 416,
    headers: {
      'Content-Range': 'bytes */' + TOTAL_SIZE,
      'Accept-Ranges': 'bytes',
      'Vary': 'Range',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function buildVideoResponseHeaders(contentLength: number, range?: { start: number; end: number }): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'video/mp4',
    'Content-Length': String(contentLength),
    'Accept-Ranges': 'bytes',
    'Vary': 'Range',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=31536000, immutable'
  };
  if (range) {
    headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + TOTAL_SIZE;
  }
  return headers;
}

app.get('/earth-orbit', async (c) => {
  const rangeHeader = c.req.header('range');
  if (c.req.method === 'HEAD') {
    if (!rangeHeader) {
      return new Response(null, {
        status: 200,
        headers: buildVideoResponseHeaders(TOTAL_SIZE)
      });
    }
    const headRange = parseHttpByteRange(rangeHeader, TOTAL_SIZE, MAX_RANGE_BYTES, DEFAULT_NO_RANGE_BYTES);
    if (!headRange) {
      return buildRangeNotSatisfiableResponse();
    }
    return new Response(null, {
      status: 206,
      headers: buildVideoResponseHeaders(headRange.end - headRange.start + 1, headRange)
    });
  }

  const parsedRange = parseHttpByteRange(rangeHeader, TOTAL_SIZE, MAX_RANGE_BYTES, DEFAULT_NO_RANGE_BYTES);
  if (!parsedRange) {
    return buildRangeNotSatisfiableResponse();
  }
  const { start, end } = parsedRange;

  const chunksToFetch = CHUNKS.filter(chunk => chunk.end >= start && chunk.start <= end);
  const sliceResults = await Promise.all(chunksToFetch.map(async (chunk) => {
    const chunkRelStart = Math.max(0, start - chunk.start);
    const chunkRelEnd = Math.min(chunk.size - 1, end - chunk.start);
    const chunkUrl = new URL(chunk.path, c.req.url).toString();
    const rangeHeaders = { 'Range': 'bytes=' + chunkRelStart + '-' + chunkRelEnd };

    let chunkRes: Response;
    try {
      chunkRes = c.env.ASSETS
        ? await c.env.ASSETS.fetch(new Request(chunkUrl, { headers: rangeHeaders }))
        : await fetchWithTimeout(chunkUrl, { headers: rangeHeaders }, VIDEO_CHUNK_TIMEOUT_MS);
    } catch {
      return null;
    }
    if (!chunkRes.ok && chunkRes.status !== 206) {
      return null;
    }

    const expectedLen = chunkRelEnd - chunkRelStart + 1;
    const buf = await chunkRes.arrayBuffer();
    if (chunkRes.status === 206) {
      const part = new Uint8Array(buf);
      return part.byteLength > expectedLen ? part.subarray(0, expectedLen) : part;
    }
    const fullArr = new Uint8Array(buf);
    return fullArr.subarray(chunkRelStart, chunkRelEnd + 1);
  }));

  if (sliceResults.some((slice) => slice === null)) {
    return new Response(null, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' }
    });
  }

  const slices = sliceResults as Uint8Array[];
  const totalLen = slices.reduce((acc, s) => acc + s.byteLength, 0);
  if (totalLen <= 0) {
    return new Response(null, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' }
    });
  }
  const combined = new Uint8Array(totalLen);
  let offset = 0;
  for (const slice of slices) {
    combined.set(slice, offset);
    offset += slice.byteLength;
  }

  const isPartial = Boolean(rangeHeader) || totalLen < TOTAL_SIZE;
  const status = isPartial ? 206 : 200;
  const headers: Record<string, string> = {
    'Content-Type': 'video/mp4',
    'Content-Length': String(totalLen),
    'Accept-Ranges': 'bytes',
    'Vary': 'Range',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=31536000, immutable'
  };
  if (isPartial) {
    headers['Content-Range'] = 'bytes ' + start + '-' + (start + totalLen - 1) + '/' + TOTAL_SIZE;
  }
  return new Response(combined, {
    status,
    headers
  });
});

export default app;
