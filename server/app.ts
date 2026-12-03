import express, { type ErrorRequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { z } from 'zod';
import { profiles } from '../shared/profiles';
import { inquirySchema, reviewSchema } from '../shared/schema';
import { triage, type AgentDependencies } from './agent';
import type { Store } from './store';
export function createApp(store: Store, deps: AgentDependencies = {}, production = false) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: production ? undefined : false }));
  app.use('/api', (req, res, next) => {
    // Mutation endpoints accept only JSON; cross-site HTML forms cannot invoke them.
    if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json')) {
      res.status(415).json({ error: 'Use application/json.' });
      return;
    }
    if (req.headers['sec-fetch-site'] === 'cross-site' && req.method !== 'GET') {
      res.status(403).json({ error: 'Cross-site writes are not allowed.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '24kb' }));
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: 60,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: 'Too many requests. Try again in a minute.' },
    }),
  );
  app.get('/api/health', (_req, res) =>
    res.json({ status: 'ok', mode: deps.llm?.apiKey ? 'llm-enabled' : 'rules' }),
  );
  app.get('/api/profiles', (_req, res) => res.json(profiles));
  app.get('/api/runs', (_req, res) => res.json(store.list()));
  // A process-local bound prevents slow provider calls from exhausting demo resources.
  const maxConcurrentTriages = 4;
  let activeTriages = 0;
  app.post('/api/triage', async (req, res, next) => {
    if (activeTriages >= maxConcurrentTriages) {
      res.setHeader('Retry-After', '2');
      res.status(503).json({ error: 'The agent is busy. Please retry in a moment.' });
      return;
    }
    activeTriages++;
    try {
      const input = inquirySchema.parse(req.body);
      const run = await triage(input.profileId, input.message, deps);
      store.add(run);
      res.status(201).json(run);
    } catch (error) {
      next(error);
    } finally {
      activeTriages--;
    }
  });
  app.patch('/api/runs/:id/review', (req, res, next) => {
    try {
      const review = reviewSchema.parse(req.body);
      if (!z.string().uuid().safeParse(req.params.id).success) {
        res.status(400).json({ error: 'Invalid run ID.' });
        return;
      }
      const run = store.get(req.params.id);
      if (!run) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      if (run.status !== 'pending' || run.version !== review.version) {
        res.status(409).json({
          error: 'This inquiry has already changed. Reload history to see the latest review.',
        });
        return;
      }
      if (run.requiresApproval && review.decision === 'approve' && !review.acknowledgeRisk) {
        res
          .status(422)
          .json({ error: 'Acknowledge the flagged risks before approving this reply.' });
        return;
      }
      const updated = {
        ...run,
        draft: review.draft,
        status: review.decision === 'approve' ? ('approved' as const) : ('escalated' as const),
        version: run.version + 1,
        updatedAt: new Date().toISOString(),
      };
      if (!store.update(updated, review.version)) {
        res.status(409).json({ error: 'Review conflict. Reload and try again.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
  if (production) {
    app.use(express.static(resolve('dist/client')));
    app.get('*', (_req, res) => res.sendFile(resolve('dist/client/index.html')));
  }
  const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        error: 'Invalid request.',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }
    if (error instanceof SyntaxError) {
      res.status(400).json({ error: 'Invalid JSON body.' });
      return;
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'type' in error &&
      error.type === 'entity.too.large'
    ) {
      res.status(413).json({ error: 'Request body is too large.' });
      return;
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'type' in error &&
      (error.type === 'charset.unsupported' || error.type === 'encoding.unsupported')
    ) {
      res.status(415).json({ error: 'Unsupported request encoding. Use UTF-8 JSON.' });
      return;
    }
    const incidentId = randomUUID();
    console.error(
      JSON.stringify({
        event: 'request_failed',
        incidentId,
        kind: error instanceof Error ? error.name : 'UnknownError',
      }),
    );
    res
      .status(500)
      .json({ error: 'Unable to complete the request. Please try again.', incidentId });
  };
  app.use(errorHandler);
  return app;
}
