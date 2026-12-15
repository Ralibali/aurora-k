import { getStockholmDateKey } from '@/features/dispatch/dispatch-utils';
import { isSwedishDate, isSwedishTime } from './swedish-date';

const months = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const weekdays = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'];
const pad = (value: string | number) => String(value).padStart(2, '0');

function parseDay(text: string, today: string) {
  const year = today.slice(0, 4);
  const iso = text.match(/\b(?:den\s+)?(\d{4,})[-.](\d{1,2})[-.](\d{1,2})(?=\b|T\d)/i);
  if (iso) return { token: iso[0], date: iso[1] + '-' + pad(iso[2]) + '-' + pad(iso[3]) };

  const written = text.match(/\b(?:den\s+)?(\d{1,2})(?::[ae])?\s+(januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december)\b(?:\s+(\d{4,})\b)?/i);
  if (written) {
    const month = months.indexOf(written[2].toLowerCase()) + 1;
    return { token: written[0], date: (written[3] || year) + '-' + pad(month) + '-' + pad(written[1]) };
  }

  const numeric = text.match(/\b(?:den\s+)?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,}))?\b/i);
  if (numeric) {
    const given = numeric[3] || year;
    return { token: numeric[0], date: (given.length === 2 ? '20' + given : given) + '-' + pad(numeric[2]) + '-' + pad(numeric[1]) };
  }

  const relative = text.match(/(?:^|(?<=\s))(övermorgon|i ?morgon|i ?dag|söndag|måndag|tisdag|onsdag|torsdag|fredag|lördag)\b/i);
  if (!relative) return null;
  const name = relative[1].toLowerCase().replace(' ', '');
  const date = new Date(today + 'T12:00Z');
  const weekday = weekdays.indexOf(name);
  const days = weekday >= 0 ? (weekday - date.getUTCDay() + 7) % 7 || 7 : name === 'övermorgon' ? 2 : name === 'imorgon' ? 1 : 0;
  date.setUTCDate(date.getUTCDate() + days);
  return { token: relative[0], date: date.toISOString().slice(0, 10) };
}

/** Remove just the identified schedule from the address candidate. Keep the
 * original order intact for review, even if an explicit date or time is invalid. */
export function orderSchedule(text: string, today = getStockholmDateKey()) {
  const day = parseDay(text, today);
  const withoutDate = day ? text.replace(day.token, ' ') : text;
  const clock = withoutDate.match(/\b(?:kl\.?|klockan)\s*(\d{1,2})(?:[:.]?(\d{2}))?\b/i)
    ?? withoutDate.match(/\bT?(\d{1,2})[:.](\d{2})\b/i);
  const time = clock ? pad(clock[1]) + ':' + (clock[2] || '00') : '08:00';
  const rest = clock ? withoutDate.replace(clock[0], ' ') : withoutDate;
  const scheduledStart = day && isSwedishDate(day.date) && isSwedishTime(time) ? day.date + 'T' + time : '';
  return { scheduledStart, rest: rest.replace(/[ \t]+/g, ' ').trim() };
}

function trimAddress(value = '') {
  return value.split(/\s+(?:ring|kontakt|tel|telefon)\b/i)[0].replace(/[,.\s]+$/, '').trim();
}

export function orderRoute(text: string) {
  const route = text.match(/(?:\bfrån|\bhämta(?:s)?\s+(?:hos|på)|\bhos)\s+(.+?)\s+(?:och\s+)?(?:(?:kör|leverera|lämna)(?:s)?\s+)?(?:till|->|→)\s+(.+?)(?:[.!?]|$)/i);
  const pickup = route?.[1] ?? text.match(/\b(?:hos|hämta(?:s)?\s+på)\s+(.+?)(?:[.!?]|$)/i)?.[1];
  const delivery = route?.[2] ?? text.match(/\b(?:kör|leverera|lämna)(?:s)?\s+(?:till|på)\s+(.+?)(?:[.!?]|$)/i)?.[1];
  return { pickup: trimAddress(pickup), delivery: trimAddress(delivery) };
}
