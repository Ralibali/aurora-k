import { supabase } from '@/integrations/supabase/client';

export async function sendDriverAssignmentPush(
  userId: string | null | undefined,
  title: string,
  body: string,
  assignmentId: string,
) {
  if (!userId || !assignmentId) return false;

  return supabase.functions.invoke('send-push', {
    body: {
      userIds: [userId],
      title,
      body,
      data: { assignmentId },
    },
  }).then(({ data, error }) => !error && data?.sent > 0).catch(() => false);
}
