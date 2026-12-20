import { useEffect } from 'react';
import { Navigate, useParams } from 'react-router';
import { inviteCodeSchema } from 'shared';

import { savePendingCode } from '@/couple/pendingCode';

/**
 * The invite link target (`/invite/K7QM3XRP`). Keeps the code in this browser and hands over
 * to the gates (sign-in, first access), which lead to the pre-filled join screen. A member of
 * a couple goes to their Home and the code is dropped.
 */
export function InviteLinkPage({ keep, to }: { keep: boolean; to: string }) {
  const { code = '' } = useParams();
  useEffect(() => {
    if (!keep || !code) return;
    const parsed = inviteCodeSchema.safeParse({ code });
    // An invalid code is kept as typed, so the join screen shows what is wrong with it.
    savePendingCode(parsed.success ? parsed.data.code : code);
  }, [code, keep]);
  return <Navigate to={to} replace />;
}
