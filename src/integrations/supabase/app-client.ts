import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { withTokenRequestDeadline } from './auth-request';
import { brokeredPreviewStorage } from './previewAuthStorage';

const projectUrl = import.meta.env.VITE_SUPABASE_URL;

export const supabase = createClient<Database>(projectUrl, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  global: { fetch: withTokenRequestDeadline(projectUrl) },
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
  },
});
