// Disposable PostgreSQL checks for driver breaks. Run from repo root: node supabase/tests/driver-breaks.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const company = id(1), otherCompany = id(2), driver = id(3), otherDriver = id(4), admin = id(5), foreignAdmin = id(6);
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
  CREATE TYPE public.app_role AS ENUM ('admin','driver');
  CREATE TABLE companies(id uuid PRIMARY KEY);
  CREATE TABLE profiles(id uuid PRIMARY KEY,company_id uuid);
  CREATE TABLE user_roles(user_id uuid,company_id uuid,role public.app_role);
  CREATE FUNCTION public.get_my_company_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='public' AS $$ SELECT company_id FROM public.profiles WHERE id=auth.uid() $$;
  CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='public' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role AND company_id=get_my_company_id()) $$;
  INSERT INTO companies VALUES('${company}'),('${otherCompany}');
  INSERT INTO profiles VALUES('${driver}','${company}'),('${otherDriver}','${company}'),('${admin}','${company}'),('${foreignAdmin}','${otherCompany}');
  INSERT INTO user_roles VALUES('${driver}','${company}','driver'),('${otherDriver}','${company}','driver'),('${admin}','${company}','admin'),('${foreignAdmin}','${otherCompany}','admin');
  GRANT USAGE ON SCHEMA public,auth TO authenticated,anon;
`);
await db.exec(await readFile('drizzle/migrations/0009_driver_breaks.sql', 'utf8'));

const as = async (role, uid = '') => { await db.exec('RESET ROLE'); await db.query("SELECT set_config('test.uid',$1,false)", [uid]); await db.exec(`SET ROLE ${role}`); };
const ago = minutes => new Date(Date.now() - minutes * 60_000).toISOString();
const save = (n, from, to = null) => db.query('SELECT * FROM public.save_driver_break($1,$2,$3)', [id(n), from, to]);
const remove = n => db.query('SELECT public.delete_driver_break($1)', [id(n)]);
const seen = async () => (await db.query('SELECT id FROM public.driver_breaks ORDER BY started_at')).rows.length;

// Signed out: nothing to read, create, change or remove.
await as('anon');
await assert.rejects(seen(), /permission denied/);
await assert.rejects(save(10, ago(30)), /permission denied/);
await assert.rejects(remove(10), /permission denied/);

// The driver starts and stops one break. Retries do not create a second row.
await as('authenticated', driver);
const start = ago(40), end = ago(10);
await save(10, start);
await save(10, start);
await assert.rejects(save(11, ago(5)), /pågår redan/);
assert.ok((await save(10, start, end)).rows[0].ended_at);
await save(10, start, end);
assert.ok((await save(10, start)).rows[0].ended_at, 'a late retry of the start does not reopen the break');
await assert.rejects(save(10, start, ago(1)), /redan avslutad/);
assert.equal(await seen(), 1);

// Added afterwards, with the limits the driver meets.
await save(12, ago(300), ago(270));
await assert.rejects(save(13, ago(280), ago(250)), /krockar/);
await assert.rejects(save(13, ago(20), ago(30)), /sluta efter/);
await assert.rejects(save(13, ago(-60)), /framtiden/);
await assert.rejects(save(13, ago(60 * 40), ago(60 * 20)), /högst 12/);
await assert.rejects(save(13, ago(60 * 24 * 8), ago(60 * 24 * 8 - 30)), /sju dagar/);

// The table itself is closed for writes.
await assert.rejects(db.query('INSERT INTO public.driver_breaks(id,company_id,driver_id,started_at) VALUES($1,$2,$3,now())', [id(14), company, driver]), /permission denied/);
await assert.rejects(db.exec('UPDATE public.driver_breaks SET ended_at=now()'), /permission denied/);
await assert.rejects(db.exec('DELETE FROM public.driver_breaks'), /permission denied/);

// A colleague cannot see, change or remove it, but can have a break at the same time.
await as('authenticated', otherDriver);
assert.equal(await seen(), 0);
await assert.rejects(save(10, start, ago(1)), /hittades inte/);
await assert.rejects(remove(10), /kan inte tas bort/);
await save(20, start, end);

// The office reads the whole company but does not write breaks for a driver.
await as('authenticated', admin);
assert.equal(await seen(), 3);
await assert.rejects(save(21, ago(30)), /som förare/);
await assert.rejects(remove(10), /kan inte tas bort/);
await as('authenticated', foreignAdmin);
assert.equal(await seen(), 0);

// The driver can remove a mistake.
await as('authenticated', driver);
await remove(12);
assert.equal(await seen(), 1);

// A break forgotten last month can be removed, a finished old one cannot.
await db.exec('RESET ROLE');
await db.exec('DELETE FROM public.driver_breaks');
await db.query("INSERT INTO public.driver_breaks VALUES($1,$2,$3,now()-interval '30 days',NULL),($4,$2,$3,now()-interval '40 days',now()-interval '40 days'+interval '30 minutes')", [id(30), company, driver, id(31)]);
await as('authenticated', driver);
await assert.rejects(save(32, ago(5)), /pågår redan/);
await remove(30);
await assert.rejects(remove(31), /äldre än sju dagar/);
await save(32, ago(5));
console.log('driver breaks: all checks passed');
