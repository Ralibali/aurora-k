export const HEARD_ABOUT_OPTIONS = [
  { value: 'google', label: 'Google' },
  { value: 'chatgpt_ai', label: 'ChatGPT eller annan AI' },
  { value: 'tips', label: 'Tips från någon' },
  { value: 'annat', label: 'Annat' },
] as const;

export type HeardAbout = (typeof HEARD_ABOUT_OPTIONS)[number]['value'];

export function isHeardAbout(value: unknown): value is HeardAbout {
  return HEARD_ABOUT_OPTIONS.some(option => option.value === value);
}

export function heardAboutLabel(value: unknown): string | null {
  return HEARD_ABOUT_OPTIONS.find(option => option.value === value)?.label ?? null;
}
