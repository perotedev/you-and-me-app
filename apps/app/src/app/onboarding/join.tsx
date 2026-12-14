import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { coupleFormErrorKey, inviteCodeSchema, type CoupleErrorKey } from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { Button, Field } from '@/components/form';
import { acceptInvite, clearPendingCode, loadPendingCode } from '@/couple';

// Without a couple, home leads back to onboarding.
const HOME = '/';

export default function JoinCoupleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { refreshCouple } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<CoupleErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  // Pre-filled from an invite link opened earlier.
  useEffect(() => {
    let active = true;
    void loadPendingCode().then((pending) => {
      if (active && pending) setCode(pending);
    });
    return () => {
      active = false;
    };
  }, []);

  async function onJoin() {
    const parsed = inviteCodeSchema.safeParse({ code });
    if (!parsed.success) {
      setError(coupleFormErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await acceptInvite(parsed.data.code);
    // The pending code has been answered either way.
    await clearPendingCode();
    if (result.error) {
      setBusy(false);
      setError(result.error);
      return;
    }
    // With a couple the guards move on to the home screen.
    await refreshCouple();
    setBusy(false);
  }

  return (
    <CenteredScreen title={t('onboarding.join.title')} subtitle={t('onboarding.join.subtitle')}>
      <Field
        label={t('onboarding.join.codeLabel')}
        value={code}
        onChangeText={setCode}
        onSubmitEditing={() => void onJoin()}
        error={error && t(error)}
        maxLength={20}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        testID="invite-code-input"
      />
      <Button
        title={t('onboarding.join.submit')}
        icon="join"
        onPress={() => void onJoin()}
        loading={busy}
        testID="join-submit"
      />
      <Button
        title={t('onboarding.back')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(HOME))}
        variant="link"
      />
    </CenteredScreen>
  );
}
