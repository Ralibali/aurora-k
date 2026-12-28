import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [company, other, driver, driver2, admin, foreignAdmin, foreignDriver, noRole] = [1, 2, 3, 4, 5, 6, 7, 8].map(id);
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
  CREATE TYPE public.app_role AS ENUM ('admin','driver');
  CREATE TABLE companies(id uuid PRIMARY KEY);
  CREATE TABLE profiles(id uuid PRIMARY KEY, company_id uuid, full_name text NOT NULL);
  CREATE TABLE user_roles(user_id uuid, company_id uuid, role public.app_role);
  CREATE FUNCTION public.get_my_company_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path='public' AS $$ SELECT company_id FROM public.profiles WHERE id=auth.uid() $$;
  CREATE FUNCTION public.has_role(uid uuid, r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='public' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role=r AND company_id=public.get_my_company_id()) $$;
  INSERT INTO companies VALUES ('${company}'),('${other}');
  INSERT INTO profiles VALUES ('${driver}','${company}','Erik'),('${driver2}','${company}','Maria'),('${admin}','${company}','Kontoret'),
    ('${foreignAdmin}','${other}','Annan'),('${foreignDriver}','${other}','Annan förare'),('${noRole}','${company}','Utan roll');
  INSERT INTO user_roles VALUES ('${driver}','${company}','driver'),('${driver2}','${company}','driver'),('${admin}','${company}','admin'),
    ('${foreignAdmin}','${other}','admin'),('${foreignDriver}','${other}','driver');
  GRANT USAGE ON SCHEMA public, auth TO authenticated, anon;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
`);
await db.exec(await readFile('drizzle/migrations/0010_containers.sql', 'utf8'));

const as = async uid => { await db.exec('RESET ROLE'); await db.query("SELECT set_config('test.uid',$1,false)", [uid]); await db.exec('SET ROLE authenticated'); };
const rows = async (sql, args) => (await db.query(sql, args)).rows;
const register = (numbers, kind = 'Öppen', volume = 10, address = 'Gården') => db.query('SELECT public.register_containers($1,$2,$3,$4) AS n', [numbers, kind, volume, address]);
let op = 100;
const move = async (container, action, f = {}, operation = id(op++)) =>
  (await db.query('SELECT * FROM public.report_container_movement($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [operation, container, action, f.customer ?? '', f.project ?? '', f.address ?? '', f.note ?? '', f.lat ?? null, f.lng ?? null])).rows[0];

// Register: office only, all or nothing.
await as(driver); await assert.rejects(register(['C-001']), /Bara kontoret/);
await as(noRole); await assert.rejects(register(['C-001']), /Bara kontoret/);
await as(admin);
const hundred = Array.from({ length: 100 }, (_, i) => `C-${String(i + 1).padStart(3, '0')}`);
assert.equal((await register(hundred)).rows[0].n, 100);
await assert.rejects(register(['C-200', 'c-001 ']), /Finns redan: c-001/);
await assert.rejects(register(['C-300', 'c-300']), /flera gånger/);
await assert.rejects(register([' ', '']), /minst ett/);
await assert.rejects(register(['C-400'], '', -1), /Kontrollera/);
await assert.rejects(register(Array.from({ length: 500 }, (_, i) => `A${i}`).concat('B')), /högst 500/);
assert.equal((await rows('SELECT * FROM containers')).length, 100, 'a refused list adds nothing');
assert.equal((await rows("SELECT * FROM container_movements WHERE action='registered'")).length, 100);
const c1 = (await rows("SELECT id FROM containers WHERE number='C-001'"))[0].id;
const c2 = (await rows("SELECT id FROM containers WHERE number='C-002'"))[0].id;

// The driver's round: leave, change text, pick up, return.
await as(driver);
await assert.rejects(move(c1, 'returned'), /redan på gården/);
await assert.rejects(move(c1, 'delivered', { customer: 'Bygg AB' }), /Ange adress/);
let c = await move(c1, 'delivered', { customer: ' Bygg AB ', project: 'P-17', address: 'Storgatan 1', note: 'Bakom huset', lat: 58.41, lng: 15.62 }, id(50));
assert.deepEqual([c.status, c.customer_name, c.project_number, c.address, c.lat, c.updated_by_name], ['on_site', 'Bygg AB', 'P-17', 'Storgatan 1', 58.41, 'Erik']);
await move(c1, 'delivered', { customer: 'Bygg AB', address: 'Storgatan 1' }, id(50));
assert.equal((await rows('SELECT * FROM container_movements WHERE container_id=$1', [c1])).length, 2, 'a repeated send adds no second movement');
await assert.rejects(move(c2, 'delivered', { address: 'X' }, id(50)), /Öppna containern igen/);
await assert.rejects(move(c1, 'delivered', { address: 'X', lat: 95, lng: 1 }), /ogiltig/);
await assert.rejects(move(c1, 'delivered', { address: 'X', lat: 58 }), /ogiltig/);
await assert.rejects(move(c1, 'stolen'), /Välj vad/);
await assert.rejects(move(c1, null), /Välj vad/);
await assert.rejects(move(c1, 'out_of_service'), /varför/);
const since = c.status_since;
await as(driver2);
c = await move(c1, 'updated', { customer: 'Bygg AB', project: 'P-18', address: 'Storgatan 1' });
assert.equal(c.project_number, 'P-18'); assert.deepEqual(c.status_since, since, 'new text does not restart the days on site');
c = await move(c1, 'picked_up', { customer: 'Fel kund', address: 'Fel adress', note: 'Full' });
assert.deepEqual([c.status, c.customer_name, c.address, c.lat, c.note], ['on_truck', 'Bygg AB', 'Storgatan 1', null, 'Full']);
await assert.rejects(move(c1, 'picked_up'), /redan hämtad/);
c = await move(c1, 'returned', { address: 'Ruta 4' });
assert.deepEqual([c.status, c.customer_name, c.project_number, c.address], ['depot', '', '', 'Ruta 4']);
const history = await rows('SELECT action, reporter_name FROM container_movements WHERE container_id=$1 ORDER BY created_at', [c1]);
assert.deepEqual(history.map(h => `${h.action}:${h.reporter_name}`), ['registered:Kontoret', 'delivered:Erik', 'updated:Maria', 'picked_up:Maria', 'returned:Maria']);

// Nobody writes to the tables directly, not even the office.
for (const uid of [driver, admin]) {
  await as(uid);
  for (const table of ['containers', 'container_movements']) {
    await assert.rejects(db.exec(`DELETE FROM ${table}`), /permission denied/);
    await assert.rejects(db.exec(`UPDATE ${table} SET note='x'`), /permission denied/);
    await assert.rejects(db.exec(`INSERT INTO ${table}(id) VALUES ('${id(99)}')`), /permission denied/);
    await assert.rejects(db.exec(`TRUNCATE ${table} CASCADE`), /permission denied/);
  }
}
const edit = (container, number, archived = false) => db.query('SELECT * FROM public.edit_container($1,$2,$3,$4,$5)', [container, number, 'Täckt', 8, archived]);
await as(driver); await assert.rejects(edit(c2, 'Z'), /Bara kontoret/);

// Another company sees nothing and changes nothing.
for (const uid of [foreignAdmin, foreignDriver]) {
  await as(uid);
  assert.equal((await rows('SELECT * FROM containers')).length, 0);
  assert.equal((await rows('SELECT * FROM container_movements')).length, 0);
  await assert.rejects(move(c1, 'delivered', { address: 'X' }), /hittades inte/);
}
await as(foreignAdmin);
await assert.rejects(edit(c1, 'Z'), /hittades inte/);
assert.equal((await register(['C-001'])).rows[0].n, 1, 'two companies can use the same number');
await as(noRole); assert.equal((await rows('SELECT * FROM containers')).length, 0);
await assert.rejects(move(c1, 'delivered', { address: 'X' }), /Logga in/);

// Office: edit, remove, reuse the number.
await as(admin);
await assert.rejects(edit(c2, 'c-001'), /används redan/);
assert.equal((await edit(c2, 'K-2')).rows[0].kind, 'Täckt');
await edit(c2, 'K-2', true);
await assert.rejects(move(c2, 'delivered', { address: 'X' }), /borttagen/);
await register(['K-2']);
await assert.rejects(edit(c2, 'K-2', false), /används redan/);
await assert.rejects(register(Array.from({ length: 500 }, (_, i) => `B${i}`)).then(() => register(Array.from({ length: 500 }, (_, i) => `D${i}`))), /rymmer 1000/);

await db.exec("RESET ROLE; SELECT set_config('test.uid','',false); SET ROLE anon");
await assert.rejects(rows('SELECT * FROM containers'), /permission denied/);
await assert.rejects(rows('SELECT * FROM container_movements'), /permission denied/);
await assert.rejects(move(c1, 'delivered', { address: 'X' }), /permission denied/);
await assert.rejects(register(['X']), /permission denied/);
await assert.rejects(edit(c1, 'X'), /permission denied/);
await db.close();
console.log('Containers: register, driver round, retry, unchangeable history, roles, company isolation and anonymous access verified.');
