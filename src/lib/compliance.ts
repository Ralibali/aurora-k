import { isSwedishDate } from '@/lib/swedish-date';

export type ExpiryStatus = 'expired' | 'warning' | 'ok' | 'none';

const WARNING_DAYS = 30;

// Parsar 'YYYY-MM-DD' som LOKALT datum (inte UTC, som new Date(sträng) gör)
// så att jämförelsen mot dagens datum blir rätt i alla tidszoner.
function parseLocalDate(dateString: string): Date {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function localToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

// Räknar ut status för ett utgångsdatum: utgånget / går ut inom 30 dagar / ok.
// Ren funktion utan beroenden så att den är enkel att testa.
export function expiryStatus(expiresAt: string | null): ExpiryStatus {
  if (!expiresAt || !isSwedishDate(expiresAt)) return 'none';
  const today = localToday();
  const expiry = parseLocalDate(expiresAt);
  if (expiry < today) return 'expired';
  const warningLimit = new Date(today);
  warningLimit.setDate(warningLimit.getDate() + WARNING_DAYS);
  if (expiry <= warningLimit) return 'warning';
  return 'ok';
}

export function daysUntil(expiresAt: string | null): number | null {
  if (!expiresAt || !isSwedishDate(expiresAt)) return null;
  return Math.round((parseLocalDate(expiresAt).getTime() - localToday().getTime()) / 86_400_000);
}

export function complianceSummary<T extends { id: string }>(
  drivers: T[],
  documents: { driver_id: string; doc_type: string; expires_at: string | null }[],
  maintenance: { due_date: string | null }[],
) {
  const withLicense = new Set(documents.filter(d => d.doc_type === 'korkort').map(d => d.driver_id));
  const driversWithoutLicense = drivers.filter(driver => !withLicense.has(driver.id));
  const dates = [...documents.map(d => d.expires_at), ...maintenance.map(m => m.due_date)];
  const counts = { expired: 0, warning: 0, none: 0, ok: 0 };
  for (const date of dates) counts[expiryStatus(date)]++;
  return {
    ...counts,
    driversWithoutLicense,
    allClear: driversWithoutLicense.length === 0 && dates.length > 0 && counts.ok === dates.length,
  };
}
