import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import { inviteCodeSchema } from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { Button, ErrorText } from '@/components/form';
import { savePendingCode } from '@/couple';
import { useTheme } from '@/theme';

const HOME = '/';

/**
 * Invite link target (`/invite/K7QM3XRP`). Keeps the code and hands over to the guards,
 * which lead through sign-in and the name step to the pre-filled join screen.
 */
export default function InviteLinkScreen() {
  const colors = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { couple } = useAuth();
  const inCouple = couple !== null;

  useEffect(() => {
    if (inCouple) return;
    let active = true;
    const parsed = inviteCodeSchema.safeParse({ code: code ?? '' });
    // An invalid code is kept as typed, so the join screen shows what is wrong with it.
    const value = parsed.success ? parsed.data.code : (code ?? '');
    void (value ? savePendingCode(value) : Promise.resolve()).finally(() => {
      if (active) router.replace(HOME);
    });
    return () => {
      active = false;
    };
  }, [code, inCouple, router]);

  if (inCouple) {
    return (
      <CenteredScreen title={t('couple.title')}>
        <ErrorText>{t('couple.errors.alreadyInCouple')}</ErrorText>
        <Button title={t('onboarding.back')} onPress={() => router.replace(HOME)} />
      </CenteredScreen>
    );
  }

  return (
    <CenteredScreen title={t('invite.opening')}>
      <ActivityIndicator color={colors.primary} />
    </CenteredScreen>
  );
}
