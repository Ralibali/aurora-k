import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [company, other, driver, customer, series, vehicle] = [1, 2, 3, 4, 5, 6].map(id);
await db.exec(`
  CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT null::uuid $$;
  CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
  CREATE FUNCTION public.get_my_company_id() RETURNS uuid LANGUAGE sql AS $$ SELECT null::uuid $$;
  CREATE FUNCTION public.update_updated_at_column() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
  CREATE TABLE companies(id uuid PRIMARY KEY);
  CREATE TABLE profiles(id uuid PRIMARY KEY,company_id uuid);
  CREATE TABLE customers(id uuid PRIMARY KEY,company_id uuid);
  CREATE TABLE vehicles(id uuid PRIMARY KEY,company_id uuid);
  CREATE TABLE assignments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),company_id uuid,
    assigned_driver_id uuid,customer_id uuid,vehicle_id uuid,title text);
  INSERT INTO companies VALUES ('${company}'), ('${other}');
  INSERT INTO profiles VALUES ('${driver}', '${company}');
  INSERT INTO customers VALUES ('${customer}', '${company}');
  INSERT INTO vehicles VALUES ('${vehicle}', '${company}');
  GRANT SELECT ON ALL TABLES IN SCHEMA public TO service_role;
  GRANT INSERT ON public.assignments TO service_role;
`);
await db.exec(await readFile('supabase/migrations/20260704193631_ab270d70-0d24-4eba-a82f-f822b4d31cab.sql', 'utf8'));
await db.exec(`
  INSERT INTO recurring_assignment_series(id, company_id, customer_id, assigned_driver_id, vehicle_id, title, address, frequency)
  VALUES ('${series}', '${company}', '${customer}', '${driver}', '${vehicle}', 'Morgontur', 'Test', 'daily');
  INSERT INTO assignments(series_id, series_date, title) VALUES ('${series}', '2026-12-15', 'Ändrad manuellt');
`);
const generate = () => db.query(`
  INSERT INTO assignments(series_id, series_date, company_id, assigned_driver_id, customer_id, vehicle_id, title)
  SELECT id, d::date, company_id, assigned_driver_id, customer_id, vehicle_id, title
  FROM recurring_assignment_series CROSS JOIN generate_series('2026-12-15'::date,'2026-12-17'::date,'1 day') d
  ON CONFLICT (series_id, series_date) DO NOTHING RETURNING id
`);
await assert.rejects(generate(), { code: '42P10' }, 'original partial index cannot match the PostgREST upsert');
await db.exec(await readFile('drizzle/migrations/0008_recurring_assignment_conflict.sql', 'utf8'));
await db.exec('SET ROLE service_role');
assert.equal((await generate()).rows.length, 2);
assert.equal((await generate()).rows.length, 0, 'retry creates no duplicates');
assert.equal((await db.query("SELECT title FROM assignments WHERE series_date='2026-12-15'")).rows[0].title, 'Ändrad manuellt');
await db.exec("INSERT INTO assignments(title) VALUES ('Manuell'), ('Manuell')");
for (const table of ['customers', 'profiles', 'vehicles']) {
  await db.exec(`RESET ROLE; UPDATE ${table} SET company_id='${other}'; SET ROLE service_role`);
  await assert.rejects(generate(), { code: '23514' }, 'service-role inserts must reject mismatched company references');
  await db.exec(`RESET ROLE; UPDATE ${table} SET company_id='${company}'; SET ROLE service_role`);
}
await db.exec(`RESET ROLE; DELETE FROM recurring_assignment_series WHERE id='${series}'`);
assert.equal((await db.query('SELECT id FROM assignments WHERE series_id IS NULL')).rows.length, 5, 'detaching a series preserves its assignments');
await db.close();
console.log('Recurring assignments: original 42P10, retries, tenant checks and detached assignments verified.');
