// Disposable PostgreSQL checks for the self-reported lead source (heard_about).
// Run from repo root: node supabase/tests/lead-heard-about.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { PGlite } = await import(pathToFileURL(resolve(process.env.PGLITE_MODULE ?? 'node_modules/@electric-sql/pglite/dist/index.js')).href);
const db = new PGlite();
await db.exec(`
create role anon; create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.platform_admins(user_id uuid primary key);
create function public.is_platform_admin(u uuid) returns boolean language sql security definer as $$ select exists(select 1 from public.platform_admins where user_id=u) $$;
create function public.update_updated_at_column() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on all functions in schema public, auth to anon, authenticated;
`);
for (const filename of ['20260408203419_21a68a18-1ff8-4943-8e4c-38cef62255f7.sql', '20260409201237_5a07ea8b-6425-44bc-9142-1487950a772e.sql']) {
  await db.exec(await readFile(`supabase/migrations/${filename}`, 'utf8'));
}
await db.exec('grant all on public.leads to anon, authenticated');

const migration = await readFile('drizzle/migrations/0007_lead_heard_about.sql', 'utf8');
await db.exec("insert into public.leads(company_name, contact_person, email) values ('Befintligt AB', 'Bo', 'before@example.test')");
await db.exec(migration);
const { rows: existing } = await db.query("select heard_about from public.leads where email = 'before@example.test'");
assert.equal(existing[0].heard_about, null);

const admin = '00000000-0000-4000-8000-000000000001';
await db.query('insert into public.platform_admins(user_id) values ($1)', [admin]);

async function as(role, sub, fn) {
  await db.exec('begin');
  try {
    await db.exec(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [sub ?? '']);
    const value = await fn();
    await db.exec('commit');
    return value;
  } catch (error) {
    await db.exec('rollback');
    throw error;
  }
}

const insertLead = (heardAbout) => as('anon', null, () => db.query(
  'insert into public.leads(company_name, contact_person, email, heard_about) values ($1, $2, $3, $4)',
  ['Åkeri AB', 'Anna', 'anna@akeri.se', heardAbout],
));

let checks = 0;
async function check(label, fn) { await fn(); checks++; console.log('ok - ' + label); }

await check('the migration can run again without changing anything', async () => {
  await db.exec(migration);
  const { rows } = await db.query("select count(*)::int as n from pg_constraint where conname = 'leads_heard_about_check'");
  assert.equal(rows[0].n, 1);
});

await check('anonymous visitors can still submit leads, with or without an answer', async () => {
  for (const source of ['chatgpt_ai', 'google', 'tips', 'annat']) await insertLead(source);
  await insertLead(null);
  await as('anon', null, () => db.query("insert into public.leads(company_name, contact_person, email) values ('Bud AB', 'Bo', 'bo@bud.se')"));
});

await check('unknown answers are rejected', async () => {
  await assert.rejects(() => insertLead('bing'), /leads_heard_about_check/);
});

await check('platform admins read the answer', async () => {
  const { rows } = await as('authenticated', admin, () => db.query('select heard_about from public.leads order by heard_about nulls last'));
  assert.deepEqual(rows.map((row) => row.heard_about), ['annat', 'chatgpt_ai', 'google', 'tips', null, null, null]);
});

await check('a visitor cannot read submitted source values', async () => {
  const { rows } = await as('anon', null, () => db.query('select heard_about from public.leads'));
  assert.deepEqual(rows, []);
});

console.log(`${checks} lead heard_about PostgreSQL checks passed.`);
await db.close();
