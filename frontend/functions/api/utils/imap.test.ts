import { describe, expect, it, vi } from 'vitest';

const mockSocketState = vi.hoisted(() => ({
  chunks: [] as Uint8Array[],
  written: [] as string[],
}));

vi.mock('cloudflare:sockets', () => ({
  connect: () => {
    let idx = 0;
    const decoder = new TextDecoder();
    return {
      readable: {
        getReader: () => ({
          read: async () => {
            if (idx < mockSocketState.chunks.length) {
              return { done: false, value: mockSocketState.chunks[idx++] };
            }
            return { done: true, value: undefined };
          },
          releaseLock: () => {},
        }),
      },
      writable: {
        getWriter: () => ({
          write: async (buf: Uint8Array) => {
            mockSocketState.written.push(decoder.decode(buf));
          },
          releaseLock: () => {},
        }),
      },
      close: async () => {},
    };
  },
}));

import {
  CloudflareImapClient,
  decodeHeaderValue,
  decodeMimeHeader,
  extractDateHeader,
  extractMessageId,
  extractSubjectHeader,
  isCompleteImageBuffer,
  isConferenceEmail,
  isNoticeEmail,
  isTalkEmail,
  parseFromHeader,
  parseRawEmail,
} from './imap';

function queueServerLines(...lines: string[]) {
  const enc = new TextEncoder();
  mockSocketState.chunks = [enc.encode(lines.join('\r\n') + '\r\n')];
  mockSocketState.written = [];
}

describe('utils/imap parsers & classifiers (Wave 102)', () => {
  it('classifies conference, talk, and notice emails accurately', () => {
    expect(isConferenceEmail({ subject: 'ICHEP 2026 International Conference Registration Open' })).toBe(true);
    expect(isTalkEmail({ subject: 'Weekly HEP Seminar: Dark Matter Direct Detection Colloquium' })).toBe(true);
    expect(isNoticeEmail({ subject: '学院关于2026年度奖学金评审的通知', sender_name: '物理学院教务' })).toBe(true);
    expect(isConferenceEmail({ subject: 'Lunch tomorrow?' })).toBe(false);
  });

  it('decodes MIME Q/B headers, extracts envelope fields, and parses raw RFC822 email', () => {
    expect(decodeMimeHeader('=?UTF-8?B?5byV5Yqb5LmL5aSW?=')).toBe('引力之外');
    expect(decodeHeaderValue('=?UTF-8?Q?Dark_Matter=20Seminar?=')).toBe('Dark Matter Seminar');
    expect(parseFromHeader('"Alice Smith" <alice@example.edu>')).toEqual({
      name: 'Alice Smith',
      email: 'alice@example.edu',
    });

    const raw = [
      'From: "Prof. Bob" <bob@buaa.edu.cn>',
      'Subject: =?UTF-8?B?57uE5Lya6YCa55+l?=',
      'Date: Mon, 22 Dec 2026 09:00:00 +0800',
      'Message-ID: <msg-102@buaa.edu.cn>',
      'Content-Type: text/plain; charset="utf-8"',
      '',
      'Welcome to this week seminar on Higgs self-coupling.',
    ].join('\r\n');

    expect(extractMessageId(raw, 'fallback-1')).toBe('msg-102@buaa.edu.cn');
    expect(extractSubjectHeader(raw)).toBe('组会通知');
    expect(extractDateHeader(raw)).toContain('2026');

    const parsed = parseRawEmail(raw, 'fallback-1');
    expect(parsed.msg_uid).toBe('msg-102@buaa.edu.cn');
    expect(parsed.subject).toBe('组会通知');
    expect(parsed.sender_email).toBe('bob@buaa.edu.cn');
    expect(parsed.body_text).toContain('Higgs self-coupling');
  });

  it('validates complete PNG and JPEG buffers and rejects truncated or wrong-magic image buffers', () => {
    const validPng = new Uint8Array(1024);
    validPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const truncatedPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const validJpeg = new Uint8Array(1024);
    validJpeg.set([0xff, 0xd8, 0xff, 0xe0]);
    const wrongMagic = new Uint8Array(1024);
    wrongMagic.set([0x00, 0x00, 0x00, 0x00]);

    expect(isCompleteImageBuffer(validPng, 'image/png')).toBe(true);
    expect(isCompleteImageBuffer(truncatedPng, 'image/png')).toBe(false);
    expect(isCompleteImageBuffer(validJpeg, 'image/jpeg')).toBe(true);
    expect(isCompleteImageBuffer(wrongMagic, 'image/jpeg')).toBe(false);
  });
});

describe('CloudflareImapClient command-injection & literal OOM hardening (Wave 102)', () => {
  it('blocks CRLF / control-char injection in sendCommand, login, and searchHeader', async () => {
    queueServerLines('* OK IMAP ready');
    const client = new CloudflareImapClient();
    await client.connect('imap.example.org', 993);

    await expect(client.sendCommand('NOOP\r\nA9999 LOGOUT')).rejects.toThrow('控制字符');
    await expect(client.login('user\r\nA9999 DELETE "INBOX"', 'secret')).rejects.toThrow('控制字符');
    await expect(client.login('user@example.org', 'pass\x00word')).rejects.toThrow('控制字符');
    await expect(client.searchHeader('Subject\r\n', 'hello')).rejects.toThrow('字段名非法');
    await expect(client.searchHeader('From;DROP', 'hello')).rejects.toThrow('字段名非法');
    await expect(client.searchHeader('Subject', 'hello\r\nA9999 NOOP')).rejects.toThrow('控制字符');
    await expect(client.searchSince(-1)).rejects.toThrow('天数范围非法');
    await expect(client.searchSince(Number.NaN)).rejects.toThrow('天数范围非法');
    await expect(client.fetchMessageHeader(0)).rejects.toThrow('正整数');
    await expect(client.fetchMessageRaw(-3)).rejects.toThrow('正整数');
    await expect(client.fetchMessageRaw(1, 999_999_999)).rejects.toThrow('字节上限非法');
    expect(mockSocketState.written).toHaveLength(0);
    await client.close();
  });

  it('rejects oversized server literals to prevent Worker OOM in fetchMessageHeader and fetchMessageRaw', async () => {
    queueServerLines('* OK IMAP ready', '* 1 FETCH (RFC822.SIZE 50000000 BODY[HEADER] {99999999}');
    const client1 = new CloudflareImapClient();
    await client1.connect('imap.example.org', 993);
    await expect(client1.fetchMessageHeader(1)).rejects.toThrow('邮件头响应体过大');
    await client1.close();

    queueServerLines('* OK IMAP ready', '* 1 FETCH (BODY[]<0> {99999999}');
    const client2 = new CloudflareImapClient();
    await client2.connect('imap.example.org', 993);
    await expect(client2.fetchMessageRaw(1, 65536)).rejects.toThrow('邮件正文响应体过大');
    await client2.close();
  });

  it('completes a valid login, inbox select, searchAll, and fetchMessageRaw session cleanly', async () => {
    const body = 'Subject: Test\r\n\r\nHello HEP';
    const enc = new TextEncoder();
    const rawResp = [
      '* OK IMAP4rev1 ready',
      'A0001 OK LOGIN completed',
      '* 2 EXISTS',
      'A0002 OK [READ-WRITE] SELECT completed',
      '* SEARCH 1 2',
      'A0003 OK SEARCH completed',
      `* 2 FETCH (BODY[]<0> {${enc.encode(body).length}}`,
      `${body})`,
      'A0004 OK FETCH completed',
      '* BYE Logging out',
      'A0005 OK LOGOUT completed',
    ].join('\r\n') + '\r\n';
    mockSocketState.chunks = [enc.encode(rawResp)];
    mockSocketState.written = [];

    const client = new CloudflareImapClient();
    const greeting = await client.connect('imap.example.org', 993);
    expect(greeting).toContain('OK IMAP4rev1');
    await client.login('alice@example.org', 'safe-pass');
    expect(await client.selectInbox()).toEqual({ exists: 2 });
    expect(await client.searchAll()).toEqual([1, 2]);
    expect(await client.fetchMessageRaw(2, 1024)).toBe(body);
    await client.logout();
    expect(mockSocketState.written[0]).toBe('A0001 LOGIN "alice@example.org" "safe-pass"\r\n');
  });
});
