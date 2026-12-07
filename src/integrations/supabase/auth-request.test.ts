import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { withTokenRequestDeadline } from './auth-request';

const project = 'https://project.example';
let client: SupabaseClient | undefined;
afterEach(() => {
  client?.auth.stopAutoRefresh();
  client = undefined;
  vi.unstubAllGlobals();
});

describe('mobile authentication transport', () => {
  it('aborts a stalled password grant before the SDK returns and permits a fresh retry', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce((_url: string, init: RequestInit) => new Promise<Response>((_, reject) => {
        init.signal!.addEventListener('abort', () => reject(new DOMException('Timed out', 'AbortError')));
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Invalid login credentials' }), { status: 400 }));
    vi.stubGlobal('fetch', fetch);
    client = createClient(project, 'test-key', {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: withTokenRequestDeadline(project, 30) },
    });
    const credentials = { email: 'driver@example.test', password: 'test-password' };
    const first = client.auth.signInWithPassword(credentials);
    expect((await first).error).toMatchObject({ name: 'AuthRetryableFetchError' });
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    const second = await client.auth.signInWithPassword(credentials);
    expect(second.error?.message).toBe('Invalid login credentials');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect((await client.auth.getSession()).data.session).toBeNull();
  });

  it('preserves cancellation on unrelated API requests', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('ok'));
    vi.stubGlobal('fetch', fetch);
    const init = { signal: new AbortController().signal };
    await withTokenRequestDeadline(project)(project + '/rest/v1/jobs', init);
    expect(fetch).toHaveBeenCalledWith(project + '/rest/v1/jobs', init);
  });
});
