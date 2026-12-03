import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { TriageRun } from '../shared/schema';
export class Store {
  private db: DatabaseSync;
  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(
      'PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, version INTEGER NOT NULL, body TEXT NOT NULL);',
    );
  }
  list(): TriageRun[] {
    return (
      this.db
        .prepare('SELECT body FROM runs ORDER BY created_at DESC, rowid DESC LIMIT 50')
        .all() as { body: string }[]
    ).map((row) => JSON.parse(row.body) as TriageRun);
  }
  get(id: string): TriageRun | undefined {
    const row = this.db.prepare('SELECT body FROM runs WHERE id = ?').get(id) as
      { body: string } | undefined;
    return row ? (JSON.parse(row.body) as TriageRun) : undefined;
  }
  add(run: TriageRun): void {
    this.db
      .prepare('INSERT INTO runs (id, created_at, version, body) VALUES (?, ?, ?, ?)')
      .run(run.id, run.createdAt, run.version, JSON.stringify(run));
  }
  update(run: TriageRun, expectedVersion: number): boolean {
    return (
      this.db
        .prepare('UPDATE runs SET version = ?, body = ? WHERE id = ? AND version = ?')
        .run(run.version, JSON.stringify(run), run.id, expectedVersion).changes === 1
    );
  }
  close(): void {
    this.db.close();
  }
}
