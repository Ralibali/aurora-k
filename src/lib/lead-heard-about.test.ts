import { describe, expect, it } from 'vitest';
import { heardAboutLabel, isHeardAbout } from './lead-heard-about';

describe('self-reported lead source', () => {
  it.each([
    ['google', 'Google'],
    ['chatgpt_ai', 'ChatGPT eller annan AI'],
    ['tips', 'Tips från någon'],
    ['annat', 'Annat'],
  ])('accepts and labels %s', (value, label) => {
    expect(isHeardAbout(value)).toBe(true);
    expect(heardAboutLabel(value)).toBe(label);
  });

  it.each([null, undefined, '', 'not-an-option'])('treats %s as unanswered', value => {
    expect(isHeardAbout(value)).toBe(false);
    expect(heardAboutLabel(value)).toBeNull();
  });
});
