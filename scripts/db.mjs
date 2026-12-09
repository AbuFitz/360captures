// Local database tooling for development against plain Postgres 16 (no Docker needed).
// reset: drop+recreate schema, apply shim + migrations + dev auth. seed: owner is created by scripts/seed.mjs.
import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = process.env.DATABASE_URL || 'postgres://postgres@localhost:54329/captures_dev';
const sqlFiles = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.sql')).sort().map((f) => path.join(root, dir, f));

export async function resetDatabase(connectionString = url, { includeDev = true } = {}) {
  const u = new URL(connectionString);
  const dbName = u.pathname.slice(1);
  if (!/^(captures_|test_)/.test(dbName) && !process.env.ALLOW_DESTRUCTIVE_RESET) {
    throw new Error(`Refusing to reset database "${dbName}" (only captures_* / test_* databases)`);
  }
  u.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: u.toString() });
  await admin.connect();
  await admin.query(`select pg_terminate_backend(pid) from pg_stat_activity where datname = $1 and pid <> pg_backend_pid()`, [dbName]);
  await admin.query(`drop database if exists "${dbName}"`);
  await admin.query(`create database "${dbName}"`);
  await admin.end();
  const c = new pg.Client({ connectionString });
  await c.connect();
  const files = [...(includeDev ? [path.join(root, 'supabase/dev/00_supabase_shim.sql')] : []),
    ...sqlFiles('supabase/migrations'), ...(includeDev ? [path.join(root, 'supabase/dev/20_dev_auth.sql')] : [])];
  for (const f of files) { await c.query(fs.readFileSync(f, 'utf8')); }
  await c.query(`insert into app.resources (name) values ('360 photo booth')`);
  await c.end();
  return files.map((f) => path.relative(root, f));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  if (cmd === 'reset') { console.log('applied:', await resetDatabase()); }
  else { console.error('usage: node scripts/db.mjs reset'); process.exit(1); }
}
