import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert } from '@/integrations/supabase/types';

/**
 * "Hur hittade du oss?" – självrapporterad källa på leads.
 * Fångar besökare som hittat oss via ChatGPT eller Google men inte har
 * utm-parametrar kvar när de skickar formuläret.
 */
export const HEARD_ABOUT_OPTIONS = [
  { value: 'google', sv: 'Google', en: 'Google' },
  { value: 'chatgpt_ai', sv: 'ChatGPT eller annan AI', en: 'ChatGPT or another AI' },
  { value: 'tips', sv: 'Tips från någon', en: 'A recommendation' },
  { value: 'annat', sv: 'Annat', en: 'Other' },
] as const;

export type HeardAbout = (typeof HEARD_ABOUT_OPTIONS)[number]['value'];

export function isHeardAbout(value: unknown): value is HeardAbout {
  return HEARD_ABOUT_OPTIONS.some((option) => option.value === value);
}

export function heardAboutLabel(value: string | null | undefined): string | null {
  return HEARD_ABOUT_OPTIONS.find((option) => option.value === value)?.sv ?? null;
}

/** Läser kolumnen från en lead-rad, även innan de genererade typerna har den. */
export function readHeardAbout(lead: object): string | null {
  const value = (lead as { heard_about?: unknown }).heard_about;
  return typeof value === 'string' ? value : null;
}

/** Lägger svaret som sista rad i ett meddelande, t.ex. i aviseringsmejlet. */
export function withHeardAboutLine(message: string | null | undefined, heardAbout: HeardAbout | null): string | null {
  const label = heardAboutLabel(heardAbout);
  if (!label) return message ?? null;
  const line = `Hittade oss via: ${label}`;
  return message ? `${message}\n\n${line}` : line;
}

type LeadInsert = TablesInsert<'leads'>;

function isMissingHeardAboutColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === 'PGRST204' || error.code === '42703' || /heard_about/.test(error.message ?? '');
}

/**
 * Sparar en lead med svaret på "Hur hittade du oss?" i kolumnen heard_about
 * (migration drizzle/migrations/0005_lead_heard_about.sql). Publiceras
 * frontend innan migrationen är deployad sparas svaret i meddelandet i
 * stället, så att ingen lead går förlorad.
 */
export async function insertLead(lead: LeadInsert, heardAbout: HeardAbout | null) {
  if (!heardAbout) return supabase.from('leads').insert(lead);
  const withColumn = { ...lead, heard_about: heardAbout } as LeadInsert;
  const result = await supabase.from('leads').insert(withColumn);
  if (!isMissingHeardAboutColumn(result.error)) return result;
  return supabase.from('leads').insert({ ...lead, message: withHeardAboutLine(lead.message, heardAbout) });
}
