import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { Button } from '@/components/form';
import { CoupleDetailsForm, createCouple } from '@/couple';

// Without a couple, home leads back to onboarding.
const HOME = '/';

export default function CreateCoupleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { refreshCouple } = useAuth();

  return (
    <CenteredScreen title={t('onboarding.create.title')}>
      <CoupleDetailsForm
        submitTitle={t('onboarding.create.submit')}
        withStage
        onSubmit={async (details, stage) => {
          const result = await createCouple(details, stage);
          // With a couple the guards move on to the home screen.
          if (!result.error) await refreshCouple();
          return result.error;
        }}
      />
      <Button
        title={t('onboarding.back')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(HOME))}
        variant="link"
      />
    </CenteredScreen>
  );
}
