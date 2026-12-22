import Database from 'better-sqlite3';

// Shared routes hold customer addresses, so they delete themselves after a week.
export function createStore(path, { keepDays = 7, now = Date.now } = {}) {
  const db = new Database(path);
  db.exec('CREATE TABLE IF NOT EXISTS routes (id TEXT PRIMARY KEY, body TEXT NOT NULL, created_at INTEGER NOT NULL)');
  const prune = () => db.prepare('DELETE FROM routes WHERE created_at < ?').run(now() - keepDays * 86400000);
  prune();
  return {
    prune,
    save(id, body) {
      prune();
      db.prepare('INSERT INTO routes (id, body, created_at) VALUES (?, ?, ?)').run(id, JSON.stringify(body), now());
    },
    get(id) {
      prune();
      const row = db.prepare('SELECT body FROM routes WHERE id = ?').get(id);
      return row ? { id, ...JSON.parse(row.body) } : null;
    }
  };
}
