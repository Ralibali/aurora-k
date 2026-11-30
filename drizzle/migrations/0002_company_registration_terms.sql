-- Preserve the existing RPC signature, owner and grants on replacement.
create or replace function public.complete_company_registration(
  _name text, _org_nr text default null, _user_full_name text default null, _phone text default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_company uuid; v_email text; v_confirmed timestamptz; v_terms jsonb;
begin
  if v_uid is null then raise exception 'Logga in först' using errcode='42501'; end if;
  if _name is null or length(btrim(_name)) not between 1 and 200 or length(coalesce(_user_full_name,''))>200 or length(coalesce(_phone,''))>50 then
    raise exception 'Kontrollera registreringsuppgifterna'; end if;
  select email,email_confirmed_at,raw_app_meta_data->'terms_acceptance' into v_email,v_confirmed,v_terms
    from auth.users where id=v_uid;
  if v_email is null or v_confirmed is null then raise exception 'Bekräfta din e-postadress först' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,0));
  select company_id into v_company from public.profiles where id=v_uid for update;
  if v_company is not null then return v_company; end if;
  -- Old memberships can be recovered above. Only a new company needs a current receipt.
  if (v_terms->>'version') is distinct from '2026-12-01'
     or nullif(v_terms->>'accepted_at','')::timestamptz is null then
    raise exception 'Godkänn de aktuella villkoren och personuppgiftsbiträdesavtalet för att fortsätta.' using errcode='42501';
  end if;
  insert into public.companies(name,org_nr,subscription_status,trial_ends_at)
  values(btrim(_name),nullif(btrim(_org_nr),''),'trialing',now()+interval '14 days') returning id into v_company;
  insert into public.profiles(id,email,full_name,phone,role,company_id)
  values(v_uid,v_email,coalesce(nullif(btrim(_user_full_name),''),split_part(v_email,'@',1)),nullif(btrim(_phone),''),'admin',v_company)
  on conflict(id) do update set email=excluded.email,full_name=excluded.full_name,phone=excluded.phone,role='admin',company_id=excluded.company_id;
  insert into public.user_roles(user_id,role,company_id) values(v_uid,'admin',v_company)
  on conflict(user_id,role) do update set company_id=excluded.company_id;
  return v_company;
end $$;
