import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/app';
import { Store } from '../server/store';
import type { TriageRun } from '../shared/schema';
let store: Store;
let app: ReturnType<typeof createApp>;
beforeEach(() => {
  store = new Store(':memory:');
  app = createApp(store);
});
afterEach(() => store.close());
async function inquiry(message = 'What are your opening hours?') {
  const res = await request(app).post('/api/triage').send({ profileId: 'dental', message });
  expect(res.status).toBe(201);
  return res.body as TriageRun;
}
describe('HTTP API and human review', () => {
  it('provides health and both business profiles', async () => {
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok', mode: 'rules' });
    expect((await request(app).get('/api/profiles')).body).toHaveLength(2);
  });
  it('persists triage history', async () => {
    const run = await inquiry();
    const res = await request(app).get('/api/runs');
    expect(res.body[0].id).toBe(run.id);
    expect(res.headers['cache-control']).toBe('no-store');
  });
  it.each([
    { profileId: 'fake', message: 'hello' },
    { profileId: 'dental', message: '' },
    { profileId: 'dental', message: ' '.repeat(10) },
    { profileId: 'dental', message: 'x'.repeat(4001) },
    { profileId: 'dental', message: 123 },
    { profileId: 'dental', message: 'hello', inject: true },
  ])('rejects invalid input %j', async (body) => {
    const res = await request(app).post('/api/triage').send(body);
    expect(res.status).toBe(400);
  });
  it('requires JSON for writes', async () => {
    expect(
      (await request(app).post('/api/triage').type('form').send({ message: 'hello' })).status,
    ).toBe(415);
  });
  it('rejects cross-site mutations', async () => {
    expect(
      (
        await request(app)
          .post('/api/triage')
          .set('Sec-Fetch-Site', 'cross-site')
          .send({ profileId: 'dental', message: 'hello' })
      ).status,
    ).toBe(403);
  });
  it('rejects malformed JSON', async () => {
    expect(
      (await request(app).post('/api/triage').set('Content-Type', 'application/json').send('{bad'))
        .status,
    ).toBe(400);
  });
  it('bounds request payload size', async () => {
    expect(
      (
        await request(app)
          .post('/api/triage')
          .send({ profileId: 'dental', message: 'x'.repeat(25000) })
      ).status,
    ).toBe(413);
  });
  it('records a human-edited approval', async () => {
    const run = await inquiry();
    const res = await request(app)
      .patch(`/api/runs/${run.id}/review`)
      .send({ version: 1, decision: 'approve', draft: 'A carefully checked human reply.' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('approved');
    expect(res.body.version).toBe(2);
    expect(store.get(run.id)?.draft).toBe('A carefully checked human reply.');
  });
  it('requires explicit risk acknowledgement for high-risk approval', async () => {
    const run = await inquiry('Severe tooth pain and swelling');
    const path = `/api/runs/${run.id}/review`;
    const body = { version: 1, decision: 'approve', draft: run.draft };
    expect((await request(app).patch(path).send(body)).status).toBe(422);
    expect(
      (
        await request(app)
          .patch(path)
          .send({ ...body, acknowledgeRisk: true })
      ).status,
    ).toBe(200);
  });
  it('allows escalation without acknowledgement', async () => {
    const run = await inquiry('Severe tooth pain');
    const res = await request(app)
      .patch(`/api/runs/${run.id}/review`)
      .send({ version: 1, decision: 'escalate', draft: run.draft });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('escalated');
  });
  it('prevents stale, repeated, and conflicting reviews', async () => {
    const run = await inquiry();
    const path = `/api/runs/${run.id}/review`;
    expect(
      (await request(app).patch(path).send({ version: 3, decision: 'approve', draft: run.draft }))
        .status,
    ).toBe(409);
    const body = { version: 1, decision: 'approve', draft: run.draft };
    const results = await Promise.all([
      request(app).patch(path).send(body),
      request(app).patch(path).send(body),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
  it('returns not-found for unknown IDs and bad-request for malformed IDs', async () => {
    const body = { version: 1, decision: 'approve', draft: 'Some approved reply.' };
    expect((await request(app).patch('/api/runs/not-an-id/review').send(body)).status).toBe(400);
    expect(
      (await request(app).patch('/api/runs/00000000-0000-4000-8000-000000000000/review').send(body))
        .status,
    ).toBe(404);
  });
  it('bounds concurrent provider calls and recovers capacity', async () => {
    let entered = 0;
    let allEntered!: () => void;
    let release!: () => void;
    const ready = new Promise<void>((resolve) => {
      allEntered = resolve;
    });
    const hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    const boundedApp = createApp(store, {
      llm: {
        apiKey: 'test-key',
        baseUrl: 'https://provider.example/v1',
        model: 'test',
        timeoutMs: 500,
      },
      fetcher: async () => {
        entered++;
        if (entered === 4) allEntered();
        await hold;
        return new Response('{}');
      },
    });
    const pending = Array.from({ length: 4 }, () =>
      request(boundedApp)
        .post('/api/triage')
        .send({ profileId: 'dental', message: 'What are your hours?' })
        .then((response) => response),
    );
    await ready;
    try {
      const busy = await request(boundedApp)
        .post('/api/triage')
        .send({ profileId: 'dental', message: 'What are your hours?' });
      expect(busy.status).toBe(503);
      expect(busy.headers['retry-after']).toBe('2');
    } finally {
      release();
      await Promise.all(pending);
    }
    expect(
      (
        await request(boundedApp)
          .post('/api/triage')
          .send({ profileId: 'dental', message: 'What are your hours?' })
      ).status,
    ).toBe(201);
  });
  it('returns 415 for unsupported JSON charsets without leaking parser internals', async () => {
    const response = await request(app)
      .post('/api/triage')
      .set('Content-Type', 'application/json; charset=iso-8859-1')
      .send('{"profileId":"dental","message":"What are your hours?"}');
    expect(response.status).toBe(415);
    expect(response.body.error).toBe('Unsupported request encoding. Use UTF-8 JSON.');
    expect(response.body).not.toHaveProperty('stack');
  });
  it('enforces the 60-request rate limit and returns Retry-After with 429', async () => {
    for (let i = 0; i < 60; i++) {
      const response = await request(app).get('/api/health');
      expect(response.status).toBe(200);
    }
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(429);
    expect(response.body.error).toContain('Too many requests');
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
  });
  it.each([
    { version: 0, decision: 'approve', draft: 'A valid draft reply.' },
    { version: 1, decision: 'send', draft: 'A valid draft reply.' },
    { version: 1, decision: 'approve', draft: ' '.repeat(20) },
    { version: 1, decision: 'approve', draft: 'x'.repeat(6001) },
    { version: 1, decision: 'approve', draft: 'A valid draft reply.', acknowledgeRisk: 'true' },
  ])('rejects invalid review contracts: %j', async (body) => {
    const run = await inquiry();
    expect((await request(app).patch(`/api/runs/${run.id}/review`).send(body)).status).toBe(400);
    expect(store.get(run.id)?.status).toBe('pending');
  });
  it('accepts trimmed boundary input and returns stable rule references', async () => {
    const run = await inquiry('  What are your hours?  ');
    expect(run.message).toBe('What are your hours?');
    expect(run.matchedRuleIds).toEqual(['DEN-HOURS']);
  });
  it('returns JSON for unknown API routes', async () => {
    const res = await request(app).get('/api/not-found');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });
});
describe('SQLite durability', () => {
  it('retains history after reopening the database', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'triageflow-test-'));
    let db = new Store(join(dir, 'test.sqlite'));
    try {
      const res = await request(createApp(db))
        .post('/api/triage')
        .send({ profileId: 'lettings', message: 'What are your opening hours?' });
      db.close();
      db = new Store(join(dir, 'test.sqlite'));
      expect(db.get(res.body.id)?.message).toBe('What are your opening hours?');
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
