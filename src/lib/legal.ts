// Contract documents a customer accepts when registering. Bump TERMS_VERSION
// whenever the terms or the data processing agreement change materially.
export const TERMS_VERSION = '2026-12-01';
export const TERMS_PATH = '/villkor';
export const DPA_PATH = '/personuppgiftsbitradesavtal';

export const SUPPLIER = {
  name: 'Aurora Media AB',
  orgNumber: '559272-0220',
  email: 'info@auroramedia.se',
} as const;

/** Stored server-side (auth app_metadata) when a customer accepts the terms. */
export type TermsAcceptance = { version: string; accepted_at: string };

export const isTermsVersion = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * Text styles for the legal pages. The Tailwind typography plugin is installed but
 * not enabled, so `prose` alone leaves headings, lists and spacing unstyled.
 */
export const LEGAL_PROSE_CLASS = [
  'mx-auto max-w-3xl px-4 py-10 text-[15px] leading-7 text-foreground/90',
  '[&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:leading-snug [&_h2]:text-foreground',
  '[&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6',
  '[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_strong]:text-foreground',
  '[&_hr]:my-10 [&_hr]:border-border',
].join(' ');
