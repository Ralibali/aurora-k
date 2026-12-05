import { beforeEach, describe, expect, it, vi } from 'vitest';

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ insert }) },
}));

import { heardAboutLabel, insertLead, isHeardAbout, readHeardAbout, withHeardAboutLine } from './lead-heard-about';

const lead = { company_name: 'Åkeri AB', contact_person: 'Anna', email: 'anna@akeri.se', message: 'Hej' };

describe('lead heard_about', () => {
  beforeEach(() => insert.mockReset());

  it('saves leads without an answer exactly as before', async () => {
    insert.mockResolvedValueOnce({ error: null });
    await insertLead(lead, null);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(lead);
  });

  it('stores the answer in heard_about', async () => {
    insert.mockResolvedValueOnce({ error: null });
    const { error } = await insertLead(lead, 'chatgpt_ai');
    expect(error).toBeNull();
    expect(insert).toHaveBeenCalledWith({ ...lead, heard_about: 'chatgpt_ai' });
  });

  it('keeps the lead when the column is not deployed yet', async () => {
    insert
      .mockResolvedValueOnce({ error: { code: 'PGRST204', message: "Could not find the 'heard_about' column of 'leads' in the schema cache" } })
      .mockResolvedValueOnce({ error: null });
    const { error } = await insertLead(lead, 'google');
    expect(error).toBeNull();
    expect(insert).toHaveBeenLastCalledWith({ ...lead, message: 'Hej\n\nHittade oss via: Google' });
  });

  it('does not retry on other errors', async () => {
    insert.mockResolvedValueOnce({ error: { code: '42501', message: 'new row violates row-level security policy' } });
    const { error } = await insertLead(lead, 'tips');
    expect(error?.code).toBe('42501');
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it('labels and validates answers', () => {
    expect(isHeardAbout('chatgpt_ai')).toBe(true);
    expect(isHeardAbout('bing')).toBe(false);
    expect(heardAboutLabel('tips')).toBe('Tips från någon');
    expect(readHeardAbout({ heard_about: 'annat' })).toBe('annat');
    expect(readHeardAbout({})).toBeNull();
    expect(withHeardAboutLine(null, 'annat')).toBe('Hittade oss via: Annat');
    expect(withHeardAboutLine('Hej', null)).toBe('Hej');
  });
});
