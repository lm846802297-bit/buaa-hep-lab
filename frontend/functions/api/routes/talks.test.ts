import { describe, expect, it } from 'vitest';
import talksRoute from './talks';
import { createToken } from '../middleware/auth';
import type { Env, UserRow } from '../types';

const TEST_SECRET = 'wave100-talks-route-integration-secret-32chars!';

function makeUser(overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 12,
    name: 'Student Talks',
    real_name: 'Student Talks',
    nickname: 'Talks',
    email: 'talks@buaa.edu.cn',
    hashed_password: 'unused',
    role: 'student',
    identity: 'student',
    avatar: '',
    bio: '',
    can_manage_seminars: 0,
    token_version: 1,
    created_at: '2026-01-01 00:00:00',
    ...overrides,
  };
}

function createMockDb(user: UserRow) {
  const talks = new Map<number, any>([
    [
      5,
      {
        id: 5,
        date: '2026-12-25',
        end_date: '',
        time: '14:00',
        title: 'Dark Matter Direct Detection',
        speaker: 'Prof. Lin',
        location: 'Room 201',
        poster_url: '',
        notes: 'Initial note',
        event_type: 'talk',
        city: '',
        organizer: '',
        sub_type: '',
        abstract_start_date: '',
        abstract_deadline: '',
        early_bird_deadline: '',
        registration_deadline: '',
        website_url: '',
        registration_url: '',
        handbook_url: '',
        source: 'manual',
        created_by_id: 12,
      },
    ],
    [
      6,
      {
        id: 6,
        date: '2026-12-26',
        end_date: '',
        time: '15:00',
        title: 'Other Member Talk',
        speaker: 'Dr. Zhou',
        location: 'Room 202',
        poster_url: '',
        notes: '',
        event_type: 'talk',
        created_by_id: 99,
      },
    ],
  ]);
  let nextId = 30;

  const prepare = (sql: string) => {
    let bound: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        bound = args;
        return stmt;
      },
      async first<T>() {
        if (sql.includes('SELECT * FROM users WHERE id = ?')) {
          return (bound[0] === user.id ? user : null) as unknown as T;
        }
        if (sql.includes('SELECT * FROM observatory_talks WHERE id = ?')) {
          return (talks.get(Number(bound[0])) || null) as unknown as T;
        }
        return null as unknown as T;
      },
      async all<T>() {
        if (sql.includes('FROM observatory_talks')) {
          return { results: Array.from(talks.values()) as unknown as T[], success: true };
        }
        return { results: [] as T[], success: true };
      },
      async run() {
        if (sql.includes('INSERT INTO observatory_talks')) {
          const id = nextId++;
          talks.set(id, {
            id,
            date: bound[0],
            end_date: bound[1],
            time: bound[2],
            title: bound[3],
            speaker: bound[4],
            location: bound[5],
            poster_url: bound[6],
            notes: bound[7],
            event_type: bound[8],
            created_by_id: user.id,
          });
          return { success: true, meta: { changes: 1, last_row_id: id } };
        }
        if (sql.includes('UPDATE observatory_talks SET')) {
          const id = Number(bound[bound.length - 1]);
          const row = talks.get(id);
          if (row) {
            row.title = bound[3];
            row.notes = bound[7];
          }
          return { success: true, meta: { changes: row ? 1 : 0 } };
        }
        if (sql.includes('DELETE FROM observatory_talks WHERE id = ?')) {
          const existed = talks.delete(Number(bound[0]));
          return { success: true, meta: { changes: existed ? 1 : 0 } };
        }
        return { success: true, meta: { changes: 0 } };
      },
    };
    return stmt;
  };

  return { prepare } as unknown as D1Database;
}

function makeEnv(db: D1Database): Env {
  return { DB: db, JWT_SECRET: TEST_SECRET } as Env;
}

describe('talks route integration (Wave 100)', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await talksRoute.fetch(new Request('http://localhost/'), makeEnv(createMockDb(makeUser())));
    expect(res.status).toBe(401);
  });

  it('validates event_type, URLs, calendar dates, and control characters on POST /', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const badType = await talksRoute.fetch(
      new Request('http://localhost/', {
        method: 'POST',
        headers,
        body: JSON.stringify({ event_type: 'party', date: '2026-12-28', time: '14:00', title: 'Test' }),
      }),
      env
    );
    expect(badType.status).toBe(400);

    const badUrl = await talksRoute.fetch(
      new Request('http://localhost/', {
        method: 'POST',
        headers,
        body: JSON.stringify({ date: '2026-12-28', time: '14:00', title: 'Test', website_url: 'javascript:alert(1)' }),
      }),
      env
    );
    expect(badUrl.status).toBe(400);

    const badDate = await talksRoute.fetch(
      new Request('http://localhost/', {
        method: 'POST',
        headers,
        body: JSON.stringify({ date: '2026-02-30', time: '14:00', title: 'Test' }),
      }),
      env
    );
    expect(badDate.status).toBe(400);

    const badNotesCtrl = await talksRoute.fetch(
      new Request('http://localhost/', {
        method: 'POST',
        headers,
        body: JSON.stringify({ date: '2026-12-28', time: '14:00', title: 'Valid Talk', notes: 'Line 1\x00Bad' }),
      }),
      env
    );
    expect(badNotesCtrl.status).toBe(400);

    const created = await talksRoute.fetch(
      new Request('http://localhost/', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          date: '2026-12-28',
          time: '14:00',
          title: 'Neutrino Mass Models',
          speaker: 'Prof. Wang',
          notes: 'Line 1\nLine 2',
        }),
      }),
      env
    );
    expect(created.status).toBe(200);
  });

  it('enforces ownership and multiline control-char guards on PUT /:id and DELETE /:id', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const forbiddenPut = await talksRoute.fetch(
      new Request('http://localhost/6', { method: 'PUT', headers, body: JSON.stringify({ title: 'Hijack' }) }),
      env
    );
    expect(forbiddenPut.status).toBe(403);

    const badNotesPut = await talksRoute.fetch(
      new Request('http://localhost/5', { method: 'PUT', headers, body: JSON.stringify({ notes: 'Bad\x1bNote' }) }),
      env
    );
    expect(badNotesPut.status).toBe(400);

    const okPut = await talksRoute.fetch(
      new Request('http://localhost/5', { method: 'PUT', headers, body: JSON.stringify({ title: 'Updated Talk', notes: 'Clean\nNotes' }) }),
      env
    );
    expect(okPut.status).toBe(200);

    const forbiddenDel = await talksRoute.fetch(
      new Request('http://localhost/6', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
      env
    );
    expect(forbiddenDel.status).toBe(403);
  });

  it('rejects control chars and parses valid announcements in POST /parse-email', async () => {
    const user = makeUser();
    const env = makeEnv(createMockDb(user));
    const token = await createToken(user, TEST_SECRET);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const badCtrl = await talksRoute.fetch(
      new Request('http://localhost/parse-email', { method: 'POST', headers, body: JSON.stringify({ text: 'Title: Test\x00' }) }),
      env
    );
    expect(badCtrl.status).toBe(400);

    const parsed = await talksRoute.fetch(
      new Request('http://localhost/parse-email', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: '报告题目：Electroweak Phase Transition\n报告人：Prof. Zhang\n时间：2026-12-29 14:30\n地点：沙河校区主楼C511',
        }),
      }),
      env
    );
    expect(parsed.status).toBe(200);
    const data = (await parsed.json()) as { title: string; date: string; time: string };
    expect(data.title).toContain('Electroweak Phase Transition');
    expect(data.date).toBe('2026-12-29');
    expect(data.time).toBe('14:30');
  });
});
