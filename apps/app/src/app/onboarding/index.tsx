import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { CenteredScreen } from '@/components/CenteredScreen';
import { SettingsLink } from '@/components/SettingsLink';
import { Button } from '@/components/form';
import { loadPendingCode } from '@/couple';

const CREATE = '/onboarding/create';
const JOIN = '/onboarding/join';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  // Arrived through an invite link: go straight to joining, pre-filled.
  useEffect(() => {
    let active = true;
    void loadPendingCode().then((code) => {
      if (active && code) router.push(JOIN);
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <CenteredScreen
      title={t('onboarding.index.title')}
      subtitle={t('onboarding.index.subtitle')}
      topAction={<SettingsLink />}
    >
      <Button
        title={t('onboarding.index.create')}
        onPress={() => router.push(CREATE)}
        testID="onboarding-create"
      />
      <Button
        title={t('onboarding.index.join')}
        onPress={() => router.push(JOIN)}
        variant="secondary"
        testID="onboarding-join"
      />
    </CenteredScreen>
  );
}
