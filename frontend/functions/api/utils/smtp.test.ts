import { describe, expect, it, vi } from 'vitest';

vi.mock('cloudflare:sockets', () => ({
  connect: () => {
    throw new Error('mock socket');
  },
}));

import {
  CloudflareSmtpClient,
  parseExternalEmails,
  formatSeminarDateTime,
  buildSeminarNoticeBody,
} from './smtp';

describe('smtp utility validation & seminar notice formatting (Wave 101)', () => {
  it('parses and deduplicates external emails while rejecting angle brackets, control chars, and oversized addresses', () => {
    const raw = 'Alice@BUAA.edu.cn, bob@ihep.ac.cn; alice@buaa.edu.cn\nbad<inject>@x.com\nctrl\x07@x.com\n' + 'a'.repeat(250) + '@b.com';
    expect(parseExternalEmails(raw)).toEqual(['alice@buaa.edu.cn', 'bob@ihep.ac.cn']);
  });

  it('blocks SMTP command/header injection before writing to socket in sendMail', async () => {
    const client = new CloudflareSmtpClient();

    await expect(
      client.sendMail({
        fromEmail: 'admin@buaa.edu.cn>\r\nRCPT TO:<evil@attacker.org',
        to: ['member@buaa.edu.cn'],
        subject: 'Seminar',
        text: 'Body',
      })
    ).rejects.toThrow();

    await expect(
      client.sendMail({
        fromEmail: 'admin@buaa.edu.cn',
        to: ['member@buaa.edu.cn>\r\nDATA'],
        subject: 'Seminar',
        text: 'Body',
      })
    ).rejects.toThrow();

    await expect(
      client.sendMail({
        fromEmail: 'admin@buaa.edu.cn',
        to: ['member@buaa.edu.cn'],
        subject: 'Seminar\r\nBcc: evil@attacker.org',
        text: 'Body',
      })
    ).rejects.toThrow();
  });

  it('formats Chinese seminar date/time and separates offline venue from online meeting number', () => {
    const dt = formatSeminarDateTime('2026-12-23', '14:30');
    expect(dt).toContain('12月23日');
    expect(dt).toContain('下午2点30分');

    const body = buildSeminarNoticeBody({
      dateStr: '2026-12-23',
      timeStr: '14:30',
      location: '沙河主楼C511 / 腾讯会议：123-456-789',
      presenterName: '张三',
      presentationsText: '李四',
      topic: '电弱相变与引力波',
      adminName: '课题组管理员',
    });
    expect(body).toContain('地点：沙河主楼C511');
    expect(body).toContain('线上：腾讯会议：123-456-789');
    expect(body).toContain('arXiv分享人：李四');
    expect(body).toContain('电弱相变与引力波');
  });
});
