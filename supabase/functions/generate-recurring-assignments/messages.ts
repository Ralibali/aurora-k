// Shared by the Edge Function and the admin UI. Historical runs may contain raw
// PostgreSQL messages, which must never be rendered as customer-facing copy.
export const generationErrors = {
  read: 'Det gick inte att läsa serierna. Försök igen om en stund.',
  references: 'Kontrollera att serien är aktiv och att kund, förare och eventuellt fordon hör till företaget.',
  setup: 'Uppdragen kunde inte skapas på grund av ett systemfel. Kontakta supporten om felet kvarstår.',
  failed: 'Det gick inte att skapa uppdragen. Försök igen om en stund.',
};

export function generationErrorMessage(error?: unknown): string {
  if (typeof error !== 'string') return generationErrors.failed;
  if (Object.values(generationErrors).includes(error)) return error;
  if (/no unique or exclusion constraint|42P10/i.test(error)) return generationErrors.setup;
  if (/foreign key constraint|23503/i.test(error)) return generationErrors.references;
  return generationErrors.failed;
}
