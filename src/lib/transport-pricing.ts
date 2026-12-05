export const MONTHLY_FEE_SEK = 449;
export const SETUP_FEE_SEK = 3500;

const swedishNumber = new Intl.NumberFormat('sv-SE');

export function formatSek(amount: number) {
  return swedishNumber.format(amount).replaceAll('\u00a0', ' ') + ' kr';
}
