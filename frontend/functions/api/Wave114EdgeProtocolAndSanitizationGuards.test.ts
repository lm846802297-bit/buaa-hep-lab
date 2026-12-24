import { describe, expect, it, vi } from 'vitest';

const socketMock = vi.hoisted(() => ({
  chunks: [] as Uint8Array[],
  written: [] as string[],
  startTlsImpl: undefined as undefined | (() => unknown),
  closedCount: 0,
}));

vi.mock('cloudflare:sockets', () => ({
  connect: () => {
    let idx = 0;
    const decoder = new TextDecoder();
    const makeSocket = (chunksRef: () => Uint8Array[], withStartTls: boolean) => ({
      readable: {
        getReader: () => ({
          read: async () => {
            const arr = chunksRef();
            if (idx < arr.length) {
              return { done: false, value: arr[idx++] };
            }
            return { done: true, value: undefined };
          },
          releaseLock: () => {},
        }),
      },
      writable: {
        getWriter: () => ({
          write: async (buf: Uint8Array) => {
            socketMock.written.push(decoder.decode(buf));
          },
          releaseLock: () => {},
        }),
      },
      ...(withStartTls && socketMock.startTlsImpl ? { startTls: socketMock.startTlsImpl } : {}),
      close: async () => {
        socketMock.closedCount += 1;
      },
    });
    return makeSocket(() => socketMock.chunks, true);
  },
}));

import { CloudflareSmtpClient, dotStuffSmtpPayload } from './utils/smtp';
import { CloudflareImapClient } from './utils/imap';
import { sanitizeUploadFilename } from './routes/files';
import { validatePublicHttpUrl } from './utils/webScraper';

function setupMockResponses(lines: string[], startTlsImpl?: () => unknown) {
  const enc = new TextEncoder();
  socketMock.chunks = lines.map(l => enc.encode(l));
  socketMock.written = [];
  socketMock.startTlsImpl = startTlsImpl;
  socketMock.closedCount = 0;
}

describe('Wave 114 edge SMTP/IMAP protocol, upload filename, and webScraper hardening', () => {
  it('blocks STARTTLS cleartext downgrade when server rejects STARTTLS or socket lacks startTls()', async () => {
    setupMockResponses([
      '220 smtp.example.org ESMTP ready\r\n',
      '250-smtp.example.org\r\n250 STARTTLS\r\n',
      '454 TLS not available\r\n',
    ]);
    const client1 = new CloudflareSmtpClient();
    await expect(client1.connect('smtp.example.org', 587, false)).rejects.toThrow('STARTTLS 握手被拒绝');
    expect(socketMock.closedCount).toBeGreaterThanOrEqual(1);

    setupMockResponses([
      '220 smtp.example.org ESMTP ready\r\n',
      '250-smtp.example.org\r\n250 STARTTLS\r\n',
      '220 Ready to start TLS\r\n',
    ], undefined);
    const client2 = new CloudflareSmtpClient();
    await expect(client2.connect('smtp.example.org', 587, false)).rejects.toThrow('不支持 STARTTLS');
    expect(socketMock.closedCount).toBeGreaterThanOrEqual(1);
  });

  it('rejects oversized SMTP line buffers, excessive multi-line responses, invalid host/port, and dot-stuffs DATA payloads', async () => {
    const client = new CloudflareSmtpClient();
    await expect(client.connect('bad\r\nhost', 465, true)).rejects.toThrow('主机名无效');
    await expect(client.connect('smtp.example.org', 70000, true)).rejects.toThrow('端口号无效');

    // Oversized single line without newline (> 1 MiB)
    const hugeChunk = new Uint8Array(1 * 1024 * 1024 + 64).fill(65);
    socketMock.chunks = [hugeChunk];
    socketMock.written = [];
    const clientOom = new CloudflareSmtpClient();
    await expect(clientOom.connect('smtp.example.org', 465, true)).rejects.toThrow('缓冲区大小限制');

    // Excessive multi-line reply (> 200 lines)
    const manyLines = Array.from({ length: 205 }, (_, i) => `250-line-${i}\r\n`).join('') + '250 OK\r\n';
    setupMockResponses([manyLines]);
    const clientLines = new CloudflareSmtpClient();
    await expect(clientLines.connect('smtp.example.org', 465, true)).rejects.toThrow('行数超出安全限制');

    // RFC 5321 §4.5.2 dot-stuffing
    expect(dotStuffSmtpPayload('.leading\r\nnormal\r\n.\r\n..double')).toBe('..leading\r\nnormal\r\n..\r\n...double');
  });

  it('hardens IMAP connect host/port validation and caps response line buffers and line counts', async () => {
    const imap = new CloudflareImapClient();
    await expect(imap.connect('imap.example.org\r\n', 993)).rejects.toThrow('主机名无效');
    await expect(imap.connect('imap.example.org', 0)).rejects.toThrow('端口号无效');

    const hugeLine = new Uint8Array(2 * 1024 * 1024 + 32).fill(66);
    socketMock.chunks = [hugeLine];
    socketMock.written = [];
    const imapOom = new CloudflareImapClient();
    await expect(imapOom.connect('imap.example.org', 993)).rejects.toThrow('缓冲区大小限制');
  });

  it('strips directory traversal prefixes and separators in sanitizeUploadFilename', () => {
    expect(sanitizeUploadFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeUploadFilename('C:\\Users\\alice\\secret\\talk.pdf')).toBe('talk.pdf');
    expect(sanitizeUploadFilename('/var/tmp/report.png')).toBe('report.png');
    expect(sanitizeUploadFilename('..')).toBe('attachment');
    expect(sanitizeUploadFilename('.')).toBe('attachment');
    expect(sanitizeUploadFilename('///')).toBe('attachment');
  });

  it('blocks numeric TLDs and oversized hostnames in validatePublicHttpUrl', () => {
    expect(() => validatePublicHttpUrl('https://conference.123/program')).toThrow(/网址主机名无效|请输入格式正确的公开网页网址/);
    const oversizedHost = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.org`;
    expect(() => validatePublicHttpUrl(`https://${oversizedHost}/`)).toThrow('网址主机名无效');
    expect(validatePublicHttpUrl('https://indico.cern.ch/event/123/').hostname).toBe('indico.cern.ch');
  });
});
