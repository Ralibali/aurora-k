// Both documents are accepted together. The database enforces this release for new companies.
export const TERMS_VERSION = '2026-12-01';
export const TERMS_REQUIRED = 'Godkänn de aktuella villkoren och personuppgiftsbiträdesavtalet för att fortsätta.';
export type TermsAcceptance = { version: string; accepted_at: string };

export function hasAcceptedCurrentTerms(value: unknown): value is TermsAcceptance {
  if (!value || typeof value !== 'object') return false;
  const receipt = value as Partial<TermsAcceptance>;
  return receipt.version === TERMS_VERSION && typeof receipt.accepted_at === 'string'
    && Number.isFinite(Date.parse(receipt.accepted_at));
}
