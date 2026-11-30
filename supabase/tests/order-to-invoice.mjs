// Disposable PostgreSQL checks for shipment details and waiting time.
// No network or persistent database. Run from repo root: node supabase/tests/order-to-invoice.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const { PGlite } = await import(pathToFileURL(resolve(process.env.PGLITE_MODULE ?? 'node_modules/@electric-sql/pglite/dist/index.js')).href);

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const companyA = id(1), companyB = id(2);
const admin = id(11), driver = id(12), otherDriver = id(13), foreignAdmin = id(14), foreignDriver = id(15);
const customer = id(21), foreignCustomer = id(22);
const job = id(31), otherJob = id(32), cancelledJob = id(33), completedJob = id(34), invoicedJob = id(35), foreignJob = id(36);

await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
  CREATE TYPE public.app_role AS ENUM ('admin', 'driver');
  CREATE TABLE public.companies(id uuid PRIMARY KEY);
  CREATE TABLE public.profiles(id uuid PRIMARY KEY, company_id uuid REFERENCES public.companies);
  CREATE TABLE public.user_roles(user_id uuid, company_id uuid, role public.app_role);
  CREATE FUNCTION public.get_my_company_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT company_id FROM public.profiles WHERE id = auth.uid() $$;
  CREATE FUNCTION public.has_role(uid uuid, r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = uid AND role = r AND company_id = public.get_my_company_id()) $$;
  CREATE TABLE public.customers(id uuid PRIMARY KEY, company_id uuid REFERENCES public.companies, name text NOT NULL);
  CREATE TABLE public.assignments(
    id uuid PRIMARY KEY, company_id uuid REFERENCES public.companies, customer_id uuid REFERENCES public.customers,
    assigned_driver_id uuid, title text NOT NULL DEFAULT 'Transport', status text NOT NULL DEFAULT 'pending',
    invoiced boolean NOT NULL DEFAULT false, actual_start timestamptz, actual_stop timestamptz
  );
  CREATE TABLE public.assignment_logs(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), assignment_id uuid, company_id uuid, user_id uuid,
    action text NOT NULL, old_value text, new_value text, created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE public.invoices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, customer_id uuid, assignment_ids uuid[] NOT NULL DEFAULT '{}');
  GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
  GRANT SELECT ON public.assignments TO authenticated;
`);
await db.query('INSERT INTO companies VALUES ($1), ($2)', [companyA, companyB]);
for (const [user, company, role] of [
  [admin, companyA, 'admin'], [driver, companyA, 'driver'], [otherDriver, companyA, 'driver'],
  [foreignAdmin, companyB, 'admin'], [foreignDriver, companyB, 'driver'],
]) {
  await db.query('INSERT INTO profiles VALUES ($1, $2)', [user, company]);
  await db.query('INSERT INTO user_roles VALUES ($1, $2, $3)', [user, company, role]);
}
await db.query("INSERT INTO customers VALUES ($1, $2, 'Kund A'), ($3, $4, 'Kund B')", [customer, companyA, foreignCustomer, companyB]);
for (const [assignment, company, cust, assignee, status, invoiced] of [
  [job, companyA, customer, driver, 'pending', false],
  [otherJob, companyA, customer, otherDriver, 'active', false],
  [cancelledJob, companyA, customer, driver, 'cancelled', false],
  [completedJob, companyA, customer, driver, 'completed', false],
  [invoicedJob, companyA, customer, driver, 'completed', true],
  [foreignJob, companyB, foreignCustomer, foreignDriver, 'pending', false],
]) {
  await db.query('INSERT INTO assignments(id, company_id, customer_id, assigned_driver_id, status, invoiced) VALUES ($1,$2,$3,$4,$5,$6)', [assignment, company, cust, assignee, status, invoiced]);
}

await db.exec(await readFile('drizzle/migrations/0002_assignment_shipment_details.sql', 'utf8'));
await db.exec(await readFile('drizzle/migrations/0003_assignment_waiting_times.sql', 'utf8'));

const results = [];
const check = async (name, fn) => { await fn(); results.push(name); };
const login = async uid => {
  await db.exec('RESET ROLE');
  await db.query("SELECT set_config('test.uid', $1, false)", [uid ?? '']);
  await db.exec(uid ? 'SET ROLE authenticated' : 'SET ROLE anon');
};
const asOwner = async () => { await db.exec('RESET ROLE'); await db.query("SELECT set_config('test.uid', '', false)"); };
const minutesAgo = minutes => new Date(Date.now() - minutes * 60000).toISOString();
const record = (op, assignment, startedAt, endedAt = null, kind = 'pickup', reason = 'queue', note = '') =>
  db.query('SELECT * FROM public.record_assignment_waiting($1,$2,$3,$4,$5,$6,$7)', [op, assignment, kind, reason, startedAt, endedAt, note]);
const stop = (wait, endedAt) => db.query('SELECT * FROM public.stop_assignment_waiting($1,$2)', [wait, endedAt]);
const adjust = (wait, startedAt, endedAt, billable, note) => db.query('SELECT * FROM public.adjust_assignment_waiting($1,$2,$3,$4,$5)', [wait, startedAt, endedAt, billable, note]);
const waits = async () => (await db.query('SELECT * FROM assignment_waiting_times ORDER BY started_at')).rows;

await check('shipment columns are optional and default to no dangerous goods', async () => {
  await asOwner();
  const row = (await db.query('SELECT dangerous_goods, customer_reference, weight_kg FROM assignments WHERE id = $1', [job])).rows[0];
  assert.deepEqual(row, { dangerous_goods: false, customer_reference: null, weight_kg: null });
});

await check('valid shipment details are stored with database rounding', async () => {
  await db.query(`UPDATE assignments SET customer_reference = 'PO-4471', goods_description = 'Byggskivor', package_count = 12,
    weight_kg = 812.36, volume_m3 = 4.567, pallet_places = 2.5, loading_meters = 1.2, dangerous_goods = true,
    dangerous_goods_note = 'UN 1203 Bensin, 3, II, 200 l', pickup_contact = 'Anna 070-111 22 33', delivery_contact = 'Lager 013-12 34 56'
    WHERE id = $1`, [job]);
  const row = (await db.query('SELECT weight_kg::text, volume_m3::text, pallet_places::text FROM assignments WHERE id = $1', [job])).rows[0];
  assert.deepEqual(row, { weight_kg: '812.4', volume_m3: '4.57', pallet_places: '2.5' });
});

await check('shipment constraints reject impossible quantities, blank texts and dangerous goods without identification', async () => {
  for (const [sql, pattern] of [
    ['UPDATE assignments SET weight_kg = -1 WHERE id = $1', /weight_kg_range/],
    ['UPDATE assignments SET package_count = 100001 WHERE id = $1', /package_count_range/],
    ['UPDATE assignments SET volume_m3 = 10000.01 WHERE id = $1', /volume_m3_range/],
    ['UPDATE assignments SET pallet_places = 1001 WHERE id = $1', /pallet_places_range/],
    ['UPDATE assignments SET loading_meters = 101 WHERE id = $1', /loading_meters_range/],
    ["UPDATE assignments SET customer_reference = '   ' WHERE id = $1", /customer_reference_length/],
    ["UPDATE assignments SET pickup_contact = repeat('x', 201) WHERE id = $1", /pickup_contact_length/],
    ['UPDATE assignments SET dangerous_goods_note = NULL WHERE id = $1', /dangerous_goods_note_required/],
  ]) await assert.rejects(db.query(sql, [job]), pattern);
  await db.query('UPDATE assignments SET dangerous_goods = false, dangerous_goods_note = NULL WHERE id = $1', [job]);
});

await check('customer waiting terms default to unpriced with 15 free minutes per started quarter', async () => {
  const row = (await db.query('SELECT waiting_price_per_hour, waiting_free_minutes, waiting_billing_increment_minutes FROM customers WHERE id = $1', [customer])).rows[0];
  assert.deepEqual(row, { waiting_price_per_hour: null, waiting_free_minutes: 15, waiting_billing_increment_minutes: 15 });
  await assert.rejects(db.query('UPDATE customers SET waiting_price_per_hour = -5 WHERE id = $1', [customer]), /waiting_price_per_hour_range/);
  await assert.rejects(db.query('UPDATE customers SET waiting_billing_increment_minutes = 0 WHERE id = $1', [customer]), /waiting_billing_increment_range/);
  await assert.rejects(db.query('UPDATE customers SET waiting_free_minutes = 601 WHERE id = $1', [customer]), /waiting_free_minutes_range/);
});

const running = id(101);
const runningStart = minutesAgo(40);
await check('assigned driver starts a wait and an offline retry returns the stored row', async () => {
  await login(driver);
  const first = (await record(running, job, runningStart)).rows[0];
  assert.equal(first.ended_at, null);
  assert.equal(first.recorded_by, driver);
  assert.equal(first.company_id, companyA);
  const retry = (await record(running, job, runningStart)).rows[0];
  assert.equal(retry.id, running);
  assert.equal((await waits()).length, 1, 'retry does not duplicate the wait');
  await assert.rejects(record(running, job, runningStart, null, 'delivery'), /Sparningsnyckeln/);
});

await check('only one wait can run per assignment', async () => {
  await assert.rejects(record(id(102), job, minutesAgo(5)), /pågår redan/);
});

await check('clients cannot write the table directly', async () => {
  await assert.rejects(db.query('INSERT INTO assignment_waiting_times(id) VALUES ($1)', [id(103)]), /permission denied/);
  await assert.rejects(db.exec("UPDATE assignment_waiting_times SET note = 'x'"), /permission denied/);
  await assert.rejects(db.exec('DELETE FROM assignment_waiting_times'), /permission denied/);
});

await check('input validation rejects unknown reasons, future times and waits over a day', async () => {
  await assert.rejects(record(id(104), job, minutesAgo(5), null, 'pickup', 'coffee'), /Välj var/);
  await assert.rejects(record(id(104), job, new Date(Date.now() + 3600000).toISOString()), /Starttiden/);
  await assert.rejects(record(id(104), job, minutesAgo(30), minutesAgo(40)), /Sluttiden/);
  await assert.rejects(record(id(104), job, minutesAgo(26 * 60), minutesAgo(60)), /högst 24 timmar/);
  await assert.rejects(record(id(104), job, minutesAgo(25 * 60), minutesAgo(23 * 60)), /äldre än ett dygn/);
  await assert.rejects(record(id(104), cancelledJob, minutesAgo(10), minutesAgo(5)), /avbokat/);
  await assert.rejects(record(id(104), completedJob, minutesAgo(10)), /både start- och sluttid/);
  await assert.rejects(record(id(104), invoicedJob, minutesAgo(10), minutesAgo(5)), /fakturerat/);
});

await check('other drivers and other companies cannot read or change the wait', async () => {
  await login(otherDriver);
  assert.equal((await waits()).length, 0);
  await assert.rejects(record(id(105), job, minutesAgo(5)), /tillgång/);
  await assert.rejects(stop(running, new Date().toISOString()), /tillgång/);
  await login(foreignAdmin);
  assert.equal((await waits()).length, 0, 'cross-company reads denied');
  await assert.rejects(stop(running, new Date().toISOString()), /hittades inte/);
  await assert.rejects(adjust(running, minutesAgo(30), minutesAgo(5), true, 'Försök'), /hittades inte/);
  await assert.rejects(record(id(105), job, minutesAgo(5)), /tillgång/);
  await login(foreignDriver);
  await assert.rejects(record(id(105), job, minutesAgo(5)), /tillgång/);
  await login(null);
  await assert.rejects(record(id(105), job, minutesAgo(5)), /permission denied/);
});

const runningEnd = minutesAgo(5);
await check('a running wait blocks invoicing until the driver stops it', async () => {
  await asOwner();
  await assert.rejects(
    db.query('INSERT INTO invoices(company_id, customer_id, assignment_ids) VALUES ($1,$2,$3)', [companyA, customer, [job]]),
    /pågående väntetid/,
  );
  await login(driver);
  await assert.rejects(stop(running, minutesAgo(45)), /efter starttiden/);
  const stopped = (await stop(running, runningEnd)).rows[0];
  assert.equal(new Date(stopped.ended_at).toISOString(), runningEnd);
  assert.equal((await stop(running, runningEnd)).rows[0].id, running, 'stopping again with the same time is idempotent');
  await assert.rejects(stop(running, minutesAgo(1)), /redan avslutad/);
  await asOwner();
  await db.query('INSERT INTO invoices(company_id, customer_id, assignment_ids) VALUES ($1,$2,$3)', [companyA, customer, [job]]);
});

await check('drivers record finished waits on completed jobs; admins may record older waits', async () => {
  await login(driver);
  const finished = (await record(id(106), completedJob, minutesAgo(90), minutesAgo(60), 'delivery', 'recipient_absent', 'Ingen öppnade')).rows[0];
  assert.equal(finished.note, 'Ingen öppnade');
  await login(admin);
  const older = (await record(id(107), completedJob, minutesAgo(30 * 60), minutesAgo(29 * 60), 'other', 'documents')).rows[0];
  assert.equal(older.recorded_by, admin);
  assert.equal((await waits()).length, 3, 'admins read all company waits');
  await login(driver);
  assert.equal((await waits()).length, 3, 'the assigned driver reads waits on own assignments');
});

await check('only admins adjust, with a reason, and the change is logged', async () => {
  await login(driver);
  await assert.rejects(adjust(id(106), minutesAgo(80), minutesAgo(60), false, 'Fel'), /Endast administratörer/);
  await login(admin);
  await assert.rejects(adjust(id(106), minutesAgo(80), minutesAgo(60), false, '  '), /Beskriv/);
  await assert.rejects(adjust(id(106), minutesAgo(60), minutesAgo(80), false, 'Fel ordning'), /starttid före sluttiden/);
  const adjusted = (await adjust(id(106), minutesAgo(80), minutesAgo(60), false, 'Kunden bjöd på väntan')).rows[0];
  assert.equal(adjusted.billable, false);
  assert.equal(adjusted.adjusted_by, admin);
  assert.equal(adjusted.adjustment_note, 'Kunden bjöd på väntan');
  await asOwner();
  const log = (await db.query("SELECT old_value, new_value FROM assignment_logs WHERE action = 'waiting_adjusted'")).rows[0];
  assert.equal(log.old_value, '30 min, debiteras');
  assert.match(log.new_value, /^20 min, debiteras ej · Kunden bjöd/);
  const actions = (await db.query("SELECT action FROM assignment_logs ORDER BY created_at, action")).rows.map(row => row.action).sort();
  assert.deepEqual(actions, ['waiting_adjusted', 'waiting_recorded', 'waiting_recorded', 'waiting_started', 'waiting_stopped']);
});

await check('invoiced assignments freeze their waits', async () => {
  await asOwner();
  await db.query('UPDATE assignments SET invoiced = true WHERE id = $1', [completedJob]);
  await login(admin);
  await assert.rejects(adjust(id(106), minutesAgo(80), minutesAgo(70), true, 'Efterhand'), /fakturerat/);
  await assert.rejects(record(id(108), completedJob, minutesAgo(20), minutesAgo(10)), /fakturerat/);
});

await check('anonymous callers cannot execute the waiting RPCs', async () => {
  await login(null);
  await assert.rejects(stop(running, new Date().toISOString()), /permission denied/);
  await assert.rejects(adjust(running, minutesAgo(30), minutesAgo(5), true, 'x'), /permission denied/);
});

await db.close();
for (const name of results) console.log(`ok - ${name}`);
console.log(`${results.length} order-to-invoice PostgreSQL checks passed.`);
