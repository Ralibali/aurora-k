// Generate concrete `assignments` rows from active `recurring_assignment_series`.
// Idempotent via UNIQUE(series_id, series_date) — safe to call from pg_cron every hour or on demand.
// Auth: service role bearer OR admin JWT (only generates for admin's own company then).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { corsHeaders as sharedCors } from "../_shared/cors.ts";
import { generationErrors } from "./messages.ts";

const corsHeaders = { ...sharedCors, "Access-Control-Allow-Methods": "POST, OPTIONS" };

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
const BUSINESS_TIME_ZONE = "Europe/Stockholm";

type Series = {
  id: string;
  company_id: string;
  customer_id: string;
  assigned_driver_id: string;
  vehicle_id: string | null;
  title: string;
  address: string;
  instructions: string | null;
  priority: string;
  scheduled_time: string; // HH:MM:SS
  duration_minutes: number;
  frequency: "daily" | "weekly" | "monthly";
  weekdays: number[];
  day_of_month: number | null;
  start_date: string;
  end_date: string | null;
  active: boolean;
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

function dateInTimeZone(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function zonedTimeToUtcIso(dateIso: string, time: string, timeZone: string): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  const [hour = 8, minute = 0, second = 0] = time.split(":").map((part) => Number(part));
  const targetWallClock = Date.UTC(year, month - 1, day, hour, minute, second);
  let utc = new Date(targetWallClock);

  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("sv-SE", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(utc);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const renderedWallClock = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour"),
      get("minute"),
      get("second"),
    );
    utc = new Date(utc.getTime() - (renderedWallClock - targetWallClock));
  }

  return utc.toISOString();
}

function occurrenceMatches(series: Series, date: Date): boolean {
  const iso = isoDate(date);
  if (iso < series.start_date) return false;
  if (series.end_date && iso > series.end_date) return false;
  if (series.frequency === "daily") return true;
  if (series.frequency === "weekly") {
    return Array.isArray(series.weekdays) && series.weekdays.includes(date.getUTCDay());
  }
  if (series.frequency === "monthly") {
    if (!series.day_of_month) return false;
    // Clamp to last day of month
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth();
    const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const target = Math.min(series.day_of_month, lastDay);
    return date.getUTCDate() === target;
  }
  return false;
}

function buildScheduledStart(dateIso: string, time: string): string {
  // Interpret scheduled_time as Swedish local wall clock, then store as UTC.
  return zonedTimeToUtcIso(dateIso, time, BUSINESS_TIME_ZONE);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  if (req.method !== "POST") return json(405, { error: "Metoden stöds inte." });

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "Logga in för att skapa uppdrag." });

  const isServiceRole = token === SERVICE_KEY;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  let restrictCompanyId: string | null = null;
  let triggeredByUser: string | null = null;
  const triggeredBy = isServiceRole ? "cron" : "admin";
  const startedAt = new Date().toISOString();

  if (!isServiceRole) {
    // The profile supplies tenant identity only. Authorization must come from
    // the protected membership for that exact user and tenant, under caller RLS.
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData?.user) return json(401, { error: "Logga in igen för att skapa uppdrag." });

    const { data: profile, error: profileError } = await userClient
      .from("profiles")
      .select("company_id")
      .eq("id", userData.user.id)
      .maybeSingle();
    const companyId = profile?.company_id;
    if (profileError || !companyId) {
      return json(403, { error: "Endast företagsadministratörer kan skapa återkommande uppdrag." });
    }
    const { data: adminRole, error: roleError } = await userClient
      .from("user_roles")
      .select("company_id")
      .eq("user_id", userData.user.id)
      .eq("company_id", companyId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError || adminRole?.company_id !== companyId) {
      return json(403, { error: "Endast företagsadministratörer kan skapa återkommande uppdrag." });
    }

    restrictCompanyId = companyId as string;
    triggeredByUser = userData.user.id;
  }

  let body: { horizon_days?: number; series_id?: string };
  try {
    const raw = await req.text();
    body = raw.trim() ? JSON.parse(raw) : {};
    if (!body || typeof body !== "object" || Array.isArray(body)
      || (body.series_id !== undefined && (typeof body.series_id !== "string" || !body.series_id.trim()))
      || (body.horizon_days !== undefined && !Number.isInteger(body.horizon_days))) {
      throw new Error();
    }
  } catch {
    return json(400, { error: "Kontrollera serien och antalet dagar." });
  }
  const horizonDays = Math.min(Math.max(body.horizon_days ?? 14, 1), 60);
  const today = new Date(`${dateInTimeZone(new Date(startedAt), BUSINESS_TIME_ZONE)}T00:00:00Z`);
  const dates = Array.from({ length: horizonDays }, (_, i) => addDays(today, i));

  type Result = { generated: number; considered: number; series: number; error?: string };
  async function logRun(companyId: string | null, result: Result) {
    try {
      const { error } = await admin.from("recurring_generation_runs").insert({
        company_id: companyId,
        triggered_by: triggeredBy,
        triggered_by_user: triggeredByUser,
        started_at: startedAt,
        finished_at: new Date().toISOString(),
        generated: result.generated,
        considered: result.considered,
        series_count: result.series,
        horizon_days: horizonDays,
        status: result.error ? "error" : "success",
        error: result.error ?? null,
      });
      if (error) throw error;
      return true;
    } catch (e) {
      console.error("Recurring generation history write failed", sqlState(e));
      return false;
    }
  }

  const total: Result = { generated: 0, considered: 0, series: 0 };
  try {
    let query = admin.from("recurring_assignment_series").select("*").eq("active", true);
    if (restrictCompanyId) query = query.eq("company_id", restrictCompanyId);
    if (body.series_id) query = query.eq("id", body.series_id);
    const { data: series, error } = await query;
    if (error) throw error;

    // Isolate tenants even on scheduled runs. A bad series in one company must
    // neither block the others nor expose their totals through the history.
    const groups = new Map<string, Series[]>();
    for (const item of (series ?? []) as Series[]) {
      const group = groups.get(item.company_id) ?? [];
      group.push(item);
      groups.set(item.company_id, group);
    }
    for (const [companyId, group] of groups) {
      const result: Result = { generated: 0, considered: 0, series: group.length };
      try {
        const rows = buildRows(group, dates);
        result.considered = rows.length;
        if (rows.length) {
          const { data, count, error: insertError } = await admin.from("assignments")
            .upsert(rows, { onConflict: "series_id,series_date", ignoreDuplicates: true, count: "exact" })
            .select("id");
          if (insertError) throw insertError;
          // Prefer the full count for large batches. Some gateways omit Content-Range.
          result.generated = count !== null && Number.isSafeInteger(count) ? count : data?.length ?? 0;
        }
      } catch (e) {
        const state = sqlState(e);
        console.error("Recurring assignment generation failed", state);
        result.error = state === "42P10" ? generationErrors.setup
          : state === "23503" || state === "23514" ? generationErrors.references
          : generationErrors.failed;
      }
      total.series += result.series;
      total.considered += result.considered;
      total.generated += result.generated;
      total.error ??= result.error;
      if (isServiceRole) await logRun(companyId, result);
    }
  } catch (e) {
    console.error("Reading recurring series failed", sqlState(e));
    total.error = generationErrors.read;
  }
  const logged = await logRun(restrictCompanyId, total);
  return json(total.error ? 500 : 200, { ...total, horizon_days: horizonDays, logged });
});

function sqlState(e: unknown): string {
  const code = e && typeof e === "object" && "code" in e ? e.code : null;
  return typeof code === "string" && /^[A-Z0-9]{5}$/.test(code) ? code : "unknown";
}

function buildRows(series: Series[], dates: Date[]) {
  type Row = {
    series_id: string;
    series_date: string;
    company_id: string;
    customer_id: string;
    assigned_driver_id: string;
    vehicle_id: string | null;
    title: string;
    address: string;
    instructions: string | null;
    priority: string;
    scheduled_start: string;
    scheduled_end: string;
    status: string;
  };

  const rows: Row[] = [];
  for (const s of series) {
    for (const d of dates) {
      if (!occurrenceMatches(s, d)) continue;
      const dateIso = isoDate(d);
      const start = buildScheduledStart(dateIso, s.scheduled_time);
      const end = new Date(new Date(start).getTime() + s.duration_minutes * 60_000).toISOString();
      rows.push({
        series_id: s.id,
        series_date: dateIso,
        company_id: s.company_id,
        customer_id: s.customer_id,
        assigned_driver_id: s.assigned_driver_id,
        vehicle_id: s.vehicle_id,
        title: s.title,
        address: s.address,
        instructions: s.instructions,
        priority: s.priority,
        scheduled_start: start,
        scheduled_end: end,
        status: "pending",
      });
    }
  }

  return rows;
}
