// Disposable PostgreSQL checks. Run from repo root: node supabase/tests/container-rent.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, admin, driver, foreign, bygg, riv, foreignCustomer, dup1, dup2] = [1, 2, 11, 12, 13, 21, 22, 23, 24, 25].map(id);
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
  CREATE TYPE public.app_role AS ENUM ('admin','driver');
  CREATE TABLE companies(id uuid PRIMARY KEY);
  CREATE TABLE profiles(id uuid PRIMARY KEY, company_id uuid, full_name text NOT NULL);
  CREATE TABLE user_roles(user_id uuid, company_id uuid, role public.app_role);
  CREATE TABLE customers(id uuid PRIMARY KEY, company_id uuid, name text NOT NULL);
  CREATE TABLE invoices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid, customer_id uuid, status text DEFAULT 'draft', lines jsonb NOT NULL DEFAULT '[]');
  CREATE FUNCTION public.get_my_company_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT company_id FROM public.profiles WHERE id=auth.uid() $$;
  CREATE FUNCTION public.has_role(uid uuid, r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role=r AND company_id=public.get_my_company_id()) $$;
  INSERT INTO companies VALUES ('${A}'),('${B}');
  INSERT INTO profiles VALUES ('${admin}','${A}','Kontoret'),('${driver}','${A}','Erik'),('${foreign}','${B}','Annan');
  INSERT INTO user_roles VALUES ('${admin}','${A}','admin'),('${driver}','${A}','driver'),('${foreign}','${B}','admin');
  INSERT INTO customers VALUES ('${bygg}','${A}','Bygg AB'),('${riv}','${A}','Riv AB'),('${foreignCustomer}','${B}','Bygg AB'),('${dup1}','${A}','Lika'),('${dup2}','${A}','lika ');
  GRANT USAGE ON SCHEMA public, auth TO anon, authenticated;
  ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
  CREATE POLICY inv ON invoices TO authenticated USING (company_id=get_my_company_id() AND has_role(auth.uid(),'admin'));
  GRANT ALL ON invoices TO authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
`);
await db.exec(await readFile('drizzle/migrations/0010_containers.sql', 'utf8'));
const owner = async () => { await db.exec('RESET ROLE'); };
const as = async uid => { await owner(); await db.query("SELECT set_config('test.uid',$1,false)", [uid ?? '']); await db.exec(uid ? 'SET ROLE authenticated' : 'SET ROLE anon'); };
const q = async (sql, args) => (await db.query(sql, args)).rows;
await as(admin); await q("SELECT public.register_containers(ARRAY['C-1','C-2','C-3','C-4','C-5'],'Öppen',10,'')");
const box = Object.fromEntries((await q('SELECT id, number FROM containers')).map(r => [r.number, r.id]));
let op = 500;
const move = (c, action, customer = '', address = 'Gatan 1') => q('SELECT * FROM public.report_container_movement($1,$2,$3,$4,$5,$6,$7)', [id(op++), box[c], action, customer, '', address, action === 'out_of_service' ? 'Trasig' : '']);
await move('C-5', 'delivered', 'Bygg AB'); // Stands out before the migration.
await owner(); await db.exec(await readFile('drizzle/migrations/0014_container_rent.sql', 'utf8'));

const rentals = c => q('SELECT *, started_on::text AS s, ended_on::text AS e FROM container_rentals WHERE container_id=$1 ORDER BY created_at, started_on', [box[c]]);
const day = async n => (await q("SELECT ((now() AT TIME ZONE 'Europe/Stockholm')::date + $1::int)::text AS d", [n]))[0].d;
const today = await day(0);
const backdate = async (rental, days, end = null) => { await owner(); await db.query("UPDATE container_rentals SET started_on = $2::date, ended_on = coalesce($3::date, ended_on) WHERE id=$1", [rental, await day(-days), end]); };

await as(admin);
assert.equal((await rentals('C-5'))[0].customer_id, bygg, 'containers already out get a rental');

// The rental follows the driver's round.
await as(driver); await move('C-1', 'delivered', ' bygg ab ');
assert.equal((await q('SELECT * FROM container_rentals')).length, 0, 'drivers see no rentals');
assert.equal((await q('SELECT * FROM container_rates')).length, 0); assert.equal((await q('SELECT * FROM container_rental_charges')).length, 0);
await assert.rejects(q("INSERT INTO container_rates VALUES ($1,'öppen',10,50)", [A]), /row-level security/);
await as(admin);
let [r1] = await rentals('C-1'); assert.deepEqual([r1.customer_id, r1.s, r1.e], [bygg, today, null]);
await as(driver); await move('C-1', 'delivered', 'Bygg AB', 'Gatan 2'); await as(admin);
let all = await rentals('C-1'); assert.equal(all.length, 1, 'a new address for the same customer is the same rental'); assert.equal(all[0].address, 'Gatan 2');
await as(driver); await move('C-1', 'updated', 'Riv AB', 'Gatan 2'); await as(admin);
assert.equal((await rentals('C-1'))[0].customer_id, riv, 'a corrected name corrects the rental');
await as(driver); await move('C-1', 'delivered', 'Bygg AB', 'Gatan 3'); await as(admin);
all = await rentals('C-1'); assert.equal(all.length, 2, 'another customer is another rental'); assert.deepEqual(all.map(r => r.e).sort(), [today, null].sort());
for (const [c, action] of [['C-2', 'picked_up'], ['C-3', 'returned'], ['C-4', 'out_of_service']]) {
  await as(driver); await move(c, 'delivered', 'Lika'); await move(c, action); await as(admin);
  const [r] = await rentals(c); assert.equal(r.e, today, action); assert.equal(r.customer_id, null, 'two customers with the same name: the office chooses');
}

// Invoicing.
const open = (await rentals('C-1')).find(r => r.e === null);
await backdate(open.id, 40);
await db.query('UPDATE customers SET container_free_days = 5, container_day_price = 60 WHERE id=$1', [bygg]);
const line = (rental, from, to) => ({ id: 'x', description: 'Hyra', quantity: 1, unit: 'dygn', unitPrice: 60, vatRate: 25, containerRentalId: rental, rentalFrom: from, rentalTo: to });
const invoice = async (customer, ...lines) => (await q('INSERT INTO invoices(company_id, customer_id, lines) VALUES ($1,$2,$3) RETURNING id', [A, customer, JSON.stringify(lines)]))[0].id;
const start = await day(-40), mid = await day(-10);
await as(admin);
await assert.rejects(invoice(riv, line(open.id, start, mid)), /annan kund/);
await assert.rejects(invoice(bygg, line(open.id, await day(-41), mid)), /ändrats/);
await assert.rejects(invoice(bygg, line(open.id, start, await day(1))), /ändrats/, 'no rent for days to come');
await assert.rejects(invoice(bygg, line(open.id, mid, mid)), /ändrats/); await assert.rejects(invoice(bygg, line(open.id, null, mid)), /ändrats/);
await assert.rejects(invoice(bygg, line(open.id, start, mid), line(open.id, start, mid)), /redan fakturerad/);
assert.equal((await q('SELECT * FROM invoices')).length, 0, 'a refused line leaves no invoice');
const first = await invoice(bygg, line(open.id, start, mid));
assert.equal((await rentals('C-1')).find(r => r.id === open.id).free_days, 5, 'free days are fixed at the first invoice');
await assert.rejects(invoice(bygg, line(open.id, await day(-11), today)), /redan fakturerad/);
await invoice(bygg, line(open.id, mid, today));
assert.equal((await q('SELECT * FROM container_rental_charges')).length, 2);
await q("UPDATE invoices SET status='sent' WHERE id=$1", [first]);
await assert.rejects(q("UPDATE invoices SET lines='[]' WHERE id=$1", [first]), /kan inte ändras/); await assert.rejects(q('UPDATE invoices SET customer_id=$2 WHERE id=$1', [first, riv]), /kan inte ändras/);
const plain = await invoice(bygg, { description: 'Transport' }); await q("UPDATE invoices SET lines='[{\"description\":\"Ny\"}]' WHERE id=$1", [plain]);
await assert.rejects(q('UPDATE invoices SET lines=$2 WHERE id=$1', [plain, JSON.stringify([line(open.id, start, mid)])]), /kan inte ändras/);
await q('DELETE FROM invoices WHERE id=$1', [first]);
assert.equal((await q('SELECT * FROM container_rental_charges')).length, 1, 'a deleted invoice frees its nights'); await invoice(bygg, line(open.id, start, mid));

// Same day out and home counts as one night.
const [short] = (await rentals('C-1')).filter(r => r.e === today);
await assert.rejects(invoice(riv, line(short.id, today, await day(2))), /ändrats/); await invoice(riv, line(short.id, today, await day(1)));

// The office adjusts.
const adjust = (r, s, e, customer = bygg, price = null, free = 5, billable = true) => q('SELECT * FROM public.adjust_container_rental($1,$2,$3,$4,$5,$6,$7)', [r, s, e, customer, price, free, billable]);
await assert.rejects(adjust(open.id, await day(-50), null), /fakturerad/); await assert.rejects(adjust(open.id, start, null, riv), /fakturerad/);
await assert.rejects(adjust(open.id, start, null, bygg, null, 0), /fakturerad/); await assert.rejects(adjust(open.id, start, today), /när containern hämtas/);
assert.equal(Number((await adjust(open.id, start, null, bygg, 75.5))[0].day_price), 75.5);
await as(driver); await move('C-1', 'picked_up'); await as(admin);
await assert.rejects(adjust(open.id, start, await day(-2)), /fakturerad till och med/); await adjust(open.id, start, today);
const [two] = await rentals('C-2');
await assert.rejects(adjust(two.id, await day(1), today), /startdatumet/); await assert.rejects(adjust(two.id, today, await day(1)), /slutdatumet/);
await assert.rejects(adjust(two.id, today, today, foreignCustomer), /Kunden hittades inte/); await assert.rejects(adjust(two.id, today, today, bygg, -1), /dygnspriset/); await assert.rejects(adjust(two.id, today, today, bygg, 1, 400), /fria dygn/);
const [fixed] = await adjust(two.id, await day(-3), today, dup1, null, null, false); assert.equal(fixed.customer_id, dup1); assert.equal(fixed.customer_name, 'Lika');
await assert.rejects(invoice(dup1, line(two.id, await day(-3), today)), /gratis/);

// Writes past the functions, drivers, other companies and the logged out.
await assert.rejects(q('UPDATE container_rentals SET day_price=0'), /permission denied/); await assert.rejects(q('DELETE FROM container_rental_charges'), /permission denied/);
await assert.rejects(q('INSERT INTO container_rental_charges SELECT * FROM container_rental_charges'), /permission denied/);
await q("INSERT INTO container_rates VALUES ($1,'öppen',10,50)", [A]); await assert.rejects(q("INSERT INTO container_rates VALUES ($1,'öppen',10,50)", [B]), /row-level security/);
await assert.rejects(q('SELECT public.match_container_customer($1,$2)', [B, 'Bygg AB']), /permission denied/);
await as(driver); await assert.rejects(adjust(two.id, today, today), /Bara kontoret/); assert.equal((await q('SELECT * FROM container_rates')).length, 0);
await as(foreign); assert.equal((await q('SELECT * FROM container_rentals')).length + (await q('SELECT * FROM container_rates')).length + (await q('SELECT * FROM container_rental_charges')).length, 0);
await assert.rejects(adjust(two.id, today, today), /hittades inte/);
await assert.rejects(q('INSERT INTO invoices(company_id, customer_id, lines) VALUES ($1,$2,$3)', [B, foreignCustomer, JSON.stringify([line(two.id, today, today)])]), /hittades inte/);
await as(null); await assert.rejects(q('SELECT * FROM container_rentals'), /permission denied/); await assert.rejects(adjust(two.id, today, today), /permission denied/);
await db.close();
console.log('Container rent: follows the round, one night once, free days, periods, adjustments, roles and company isolation verified.');
