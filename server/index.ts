import 'dotenv/config';
import { z } from 'zod';
import { createApp } from './app';
import { Store } from './store';
const config = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_PATH: z.string().min(1).default('./data/triageflow.sqlite'),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_BASE_URL: z
      .string()
      .url()
      .refine((v) => new URL(v).protocol === 'https:', 'Provider URL must use HTTPS')
      .default('https://api.openai.com/v1'),
    OPENAI_MODEL: z.string().min(1).default('gpt-4o-mini'),
    LLM_TIMEOUT_MS: z.coerce.number().int().min(500).max(30000).default(10000),
  })
  .parse(process.env);
const store = new Store(config.DATABASE_PATH);
const server = createApp(
  store,
  {
    llm: {
      apiKey: config.OPENAI_API_KEY,
      baseUrl: config.OPENAI_BASE_URL,
      model: config.OPENAI_MODEL,
      timeoutMs: config.LLM_TIMEOUT_MS,
    },
  },
  process.env.NODE_ENV === 'production' || process.argv[1]?.endsWith('dist/server.js'),
).listen(config.PORT, '0.0.0.0', () =>
  console.log(
    JSON.stringify({
      event: 'server_started',
      port: config.PORT,
      mode: config.OPENAI_API_KEY ? 'llm-enabled' : 'rules',
    }),
  ),
);
for (const signal of ['SIGTERM', 'SIGINT'])
  process.on(signal, () => {
    server.close(() => {
      store.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  });
