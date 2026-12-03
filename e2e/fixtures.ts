import { test as base } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Real production server, isolated database and rate-limit counters per browser test. */
class TestServer {
  readonly url = 'http://127.0.0.1:4173';
  private child?: ChildProcess;
  private logs = '';

  constructor(private databasePath: string) {}

  async start(): Promise<void> {
    const child = spawn(process.execPath, ['dist/server.js'], {
      env: {
        ...process.env,
        PORT: '4173',
        DATABASE_PATH: this.databasePath,
        OPENAI_API_KEY: '',
        NODE_ENV: 'production',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    this.child = child;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(
        () => finish(new Error(`Server startup timed out. ${this.logs}`)),
        10000,
      );
      const onData = (data: Buffer) => {
        this.logs = (this.logs + data.toString()).slice(-10000);
        if (this.logs.includes('"event":"server_started"')) finish();
      };
      const onError = (error: Error) => finish(error);
      const onExit = (code: number | null) =>
        finish(new Error(`Server exited (${code}). ${this.logs}`));
      const finish = (error?: Error) => {
        clearTimeout(timeout);
        child.stdout?.off('data', onData);
        child.stderr?.off('data', onData);
        child.off('error', onError);
        child.off('exit', onExit);
        if (error) reject(error);
        else resolve();
      };
      child.stdout?.on('data', onData);
      child.stderr?.on('data', onData);
      child.once('error', onError);
      child.once('exit', onExit);
    });
  }

  async stop(): Promise<void> {
    const child = this.child;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        child.kill('SIGKILL');
        reject(new Error('Server did not shut down gracefully.'));
      }, 7000);
      child.once('exit', () => {
        clearTimeout(timeout);
        resolve();
      });
      child.kill('SIGTERM');
    });
    this.child = undefined;
  }

  async restart(): Promise<void> {
    await this.stop();
    this.logs = '';
    await this.start();
  }
}

export const test = base.extend<{ server: TestServer }>({
  server: async ({}, use) => {
    const directory = await mkdtemp(join(tmpdir(), 'triageflow-browser-'));
    const server = new TestServer(join(directory, 'test.sqlite'));
    try {
      await server.start();
      await use(server);
    } finally {
      await server.stop();
      await rm(directory, { recursive: true, force: true });
    }
  },
  baseURL: async ({ server }, use) => {
    await use(server.url);
  },
});
export { expect } from '@playwright/test';
