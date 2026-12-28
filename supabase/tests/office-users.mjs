// Disposable PostgreSQL checks. Run from repo root: node supabase/tests/office-users.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const A = id(1), B = id(2);
const [owner, driver, foreign, anna, bo, stranger, platform] = [11, 12, 13, 14, 15, 16, 17].map(id);
await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE TYPE public.app_role AS ENUM ('admin','driver');
  CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  CREATE TABLE companies(id uuid PRIMARY KEY, name text);
  CREATE TABLE profiles(id uuid PRIMARY KEY REFERENCES auth.users, company_id uuid REFERENCES companies, email text, full_name text NOT NULL, role text NOT NULL DEFAULT 'driver' CHECK (role IN ('admin','driver')));
  CREATE TABLE user_roles(user_id uuid REFERENCES auth.users, role public.app_role, company_id uuid REFERENCES companies, UNIQUE(user_id, role));
  CREATE TABLE platform_admins(user_id uuid PRIMARY KEY);
  CREATE TABLE invitations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies, email text NOT NULL, name text, token uuid UNIQUE DEFAULT gen_random_uuid(),
    accepted_at timestamptz, created_at timestamptz DEFAULT now(), accepted_by uuid REFERENCES auth.users, expires_at timestamptz DEFAULT now() + interval '7 days');
  CREATE FUNCTION public.get_my_company_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT company_id FROM public.profiles WHERE id=auth.uid() $$;
  CREATE FUNCTION public.has_role(u uuid, r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=u AND role=r AND company_id=public.get_my_company_id()) $$;
  CREATE FUNCTION public.is_platform_admin(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.platform_admins WHERE user_id=_user_id) $$;
  -- The two functions that 0012 replaces must exist with their grants.
  CREATE FUNCTION public.accept_invitation(p_token uuid, p_user_id uuid) RETURNS void LANGUAGE sql AS $$ SELECT $$;
  CREATE FUNCTION public.lookup_invitation_by_token(p_token uuid) RETURNS json LANGUAGE sql AS $$ SELECT null::json $$;
  REVOKE ALL ON FUNCTION public.accept_invitation(uuid,uuid) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.accept_invitation(uuid,uuid) TO authenticated;
  GRANT EXECUTE ON FUNCTION public.lookup_invitation_by_token(uuid) TO anon, authenticated;
  ALTER TABLE profiles ENABLE ROW LEVEL SECURITY; ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY; ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Admins can read company profiles" ON profiles FOR SELECT TO authenticated USING (company_id = get_my_company_id() AND has_role(auth.uid(),'admin'));
  CREATE POLICY "Users can read own profile" ON profiles FOR SELECT TO authenticated USING (id = auth.uid());
  CREATE POLICY "Admins can delete company profiles" ON profiles FOR DELETE TO authenticated USING (company_id = get_my_company_id() AND has_role(auth.uid(),'admin'));
  CREATE POLICY "Admins can view company user roles" ON user_roles FOR SELECT TO authenticated USING (company_id = get_my_company_id() AND has_role(auth.uid(),'admin'));
  CREATE POLICY "Admins can delete company user roles" ON user_roles FOR DELETE TO authenticated USING (company_id = get_my_company_id() AND has_role(auth.uid(),'admin'));
  CREATE POLICY "Admins invitations" ON invitations TO authenticated USING (company_id = get_my_company_id() AND has_role(auth.uid(),'admin')) WITH CHECK (company_id = get_my_company_id() AND has_role(auth.uid(),'admin'));
  GRANT USAGE ON SCHEMA public, auth TO anon, authenticated;
  GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
  INSERT INTO companies VALUES ('${A}','Åkeri A'),('${B}','Åkeri B');
  INSERT INTO auth.users VALUES ('${owner}','agare@a.se',now()),('${driver}','forare@a.se',now()),('${foreign}','chef@b.se',now()),('${anna}','anna@a.se',now()),('${bo}','bo@a.se',now()),('${stranger}','annan@x.se',now()),('${platform}','plattform@a.se',now());
  INSERT INTO profiles VALUES ('${owner}','${A}','agare@a.se','Ägaren','admin'),('${driver}','${A}','forare@a.se','Föraren','driver'),('${foreign}','${B}','chef@b.se','Chefen','admin'),
    ('${anna}',NULL,'anna@a.se','anna','driver'),('${bo}',NULL,'bo@a.se','bo','driver'),('${stranger}',NULL,'annan@x.se','annan','driver'),('${platform}','${A}','plattform@a.se','Plattform','admin');
  INSERT INTO user_roles VALUES ('${owner}','admin','${A}'),('${driver}','driver','${A}'),('${foreign}','admin','${B}'),('${platform}','admin','${A}');
  INSERT INTO platform_admins VALUES ('${platform}');
  INSERT INTO invitations(token, company_id, email) VALUES ('${id(90)}','${A}','bo@a.se');
`);
const lockTestOldRule = async () => { // Shows the gap that 0012 closes.
  await db.exec('BEGIN'); await login(platform);
  const gone = (await db.query('DELETE FROM user_roles WHERE user_id=$1 RETURNING user_id', [owner])).rows.length;
  await db.exec('ROLLBACK'); await db.exec('RESET ROLE'); return gone;
};
async function login(uid, role = 'authenticated') { await db.exec('RESET ROLE'); await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid ?? '']); await db.exec(`SET ROLE ${role}`); }
const q = async (sql, args) => (await db.query(sql, args)).rows;
const invite = async (email, name = 'Anna Kontor') => (await q('SELECT public.invite_office_user($1,$2) AS token', [email, name]))[0].token;
const accept = (token, uid) => db.query('SELECT public.accept_invitation($1,$2)', [token, uid]);
const remove = uid => db.query('SELECT public.remove_office_user($1)', [uid]);
const roleOf = async uid => { await db.exec('RESET ROLE'); return { profile: (await q('SELECT role, company_id FROM profiles WHERE id=$1', [uid]))[0], roles: (await q('SELECT role FROM user_roles WHERE user_id=$1', [uid])).map(r => r.role) }; };

assert.equal(await lockTestOldRule(), 1, 'before: one admin could delete another');
await db.exec(await readFile('drizzle/migrations/0012_office_users.sql', 'utf8'));

// Who can invite.
await login(driver); await assert.rejects(invite('x@a.se'), /Bara kontoret/); await assert.rejects(q('SELECT * FROM list_office_users()'), /Bara kontoret/);
await login(stranger); await assert.rejects(invite('x@a.se'), /Bara kontoret/);
await login('', 'anon'); await assert.rejects(invite('x@a.se'), /permission denied/); await assert.rejects(remove(owner), /permission denied/); await assert.rejects(q('SELECT * FROM list_office_users()'), /permission denied/);
await login(owner);
await assert.rejects(invite('fel'), /e-postadressen/); await assert.rejects(invite('x@a.se', ' '), /namn/);
await assert.rejects(invite('Agare@A.se'), /redan en inloggning/); await assert.rejects(invite('forare@a.se'), /används av en förare/);
const old = await invite('anna@a.se'); const token = await invite(' Anna@A.se ');
assert.notEqual(old, token); assert.equal((await q("SELECT * FROM invitations WHERE role='admin'")).length, 1, 'a new invitation replaces the old link');

// The invitation page sees the role and the company, also when logged out.
await login('', 'anon');
const seen = (await q('SELECT public.lookup_invitation_by_token($1) AS i', [token]))[0].i;
assert.deepEqual([seen.role, seen.company_name, seen.email], ['admin', 'Åkeri A', 'anna@a.se']);

// Accept: right person only.
await login(stranger); await assert.rejects(accept(token, stranger), /annan e-postadress/); await assert.rejects(accept(token, anna), /din egen/);
await login(anna); await assert.rejects(accept(old, anna), /ogiltig/);
await accept(token, anna); await accept(token, anna);
assert.deepEqual(await roleOf(anna), { profile: { role: 'admin', company_id: A }, roles: ['admin'] });
await login(anna); assert.equal((await q('SELECT * FROM user_roles')).length, 4, 'the colleague sees the company');

// An ordinary invitation still gives a driver.
await login(bo); await accept(id(90), bo);
assert.deepEqual(await roleOf(bo), { profile: { role: 'driver', company_id: A }, roles: ['driver'] });
// A driver cannot become an administrator, even with a row written past the function.
await login(owner); await db.query("INSERT INTO invitations(token,company_id,email,role) VALUES ($1,$2,'forare@a.se','admin')", [id(91), A]);
await login(driver); await assert.rejects(accept(id(91), driver), /tillhör en förare/);
assert.deepEqual((await roleOf(driver)).roles, ['driver']);
// Nobody can invite into another company, or make themselves an administrator.
await login(foreign); await assert.rejects(db.query("INSERT INTO invitations(company_id,email,role) VALUES ($1,'chef@b.se','admin')", [A]), /row-level security/);
await login(driver); await assert.rejects(db.query("INSERT INTO invitations(company_id,email,role) VALUES ($1,'annan@x.se','admin')", [A]), /row-level security/);

// Removing.
await login(owner);
const list = await q('SELECT full_name, removable FROM list_office_users()');
assert.deepEqual(Object.fromEntries(list.map(r => [r.full_name, r.removable])), { 'Anna Kontor': true, 'Plattform': false, 'Ägaren': false });
await assert.rejects(remove(owner), /inte tas bort/); await assert.rejects(remove(driver), /inte tas bort/); await assert.rejects(remove(foreign), /inte tas bort/); await assert.rejects(remove(platform), /inte tas bort/);
await login(anna); await assert.rejects(remove(owner), /inte tas bort/); await assert.rejects(remove(anna), /inte tas bort/);
assert.equal((await q('DELETE FROM user_roles WHERE user_id=$1 RETURNING user_id', [owner])).length, 0, 'the owner cannot be deleted past the function');
assert.equal((await q('DELETE FROM profiles WHERE id=$1 RETURNING id', [owner])).length, 0);
await login(driver); await assert.rejects(remove(anna), /Bara kontoret/);
await login(foreign); await assert.rejects(remove(anna), /inte tas bort/);
await login(owner); await remove(anna);
assert.deepEqual(await roleOf(anna), { profile: { role: 'driver', company_id: null }, roles: [] });
await login(anna);
assert.equal((await q('SELECT * FROM user_roles')).length, 0, 'access ends at once'); assert.equal((await q('SELECT * FROM invitations')).length, 0);
await assert.rejects(accept(token, anna), /redan använts/, 'the old link does not work again');
await login(owner); const again = await invite('anna@a.se'); await login(anna); await accept(again, anna);
assert.deepEqual((await roleOf(anna)).roles, ['admin'], 'a removed colleague can be invited again');
// Drivers can still be removed as before.
await login(owner); assert.equal((await q('DELETE FROM user_roles WHERE user_id=$1 RETURNING user_id', [bo])).length, 1);
await db.close();
console.log('Office users: invite, right recipient, driver kept apart, owner protected, immediate removal and company isolation verified.');
