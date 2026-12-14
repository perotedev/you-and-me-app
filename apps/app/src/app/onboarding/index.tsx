import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { formatDateTime, type CoupleErrorKey } from 'shared';

import { useAuth } from '@/auth';
import { CenteredScreen } from '@/components/CenteredScreen';
import { SettingsLink } from '@/components/SettingsLink';
import { Button, ErrorText } from '@/components/form';
import { fetchDeletedCouple, loadPendingCode, restoreCouple, type DeletedCouple } from '@/couple';
import { useLocale } from '@/i18n';
import { type Palette, useThemedStyles } from '@/theme';

const CREATE = '/onboarding/create';
const JOIN = '/onboarding/join';

export default function OnboardingScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const { refreshCouple } = useAuth();
  const { formattingLocale } = useLocale();
  const [deleted, setDeleted] = useState<DeletedCouple | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<CoupleErrorKey | null>(null);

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

  // A space this person deleted less than 24 hours ago can still be restored.
  useEffect(() => {
    let active = true;
    void fetchDeletedCouple().then((space) => {
      if (active) setDeleted(space);
    });
    return () => {
      active = false;
    };
  }, []);

  async function restore(space: DeletedCouple) {
    setRestoring(true);
    setError(null);
    const result = await restoreCouple(space.id);
    if (result.error) {
      setError(result.error);
      setRestoring(false);
      // Too late or no longer this person's: the card has nothing left to offer.
      if (result.error !== 'couple.errors.generic') setDeleted(await fetchDeletedCouple());
      return;
    }
    // With a couple again, the guards move on to the home screen.
    await refreshCouple();
    setRestoring(false);
  }

  return (
    <CenteredScreen
      title={t('onboarding.index.title')}
      subtitle={t('onboarding.index.subtitle')}
      topAction={<SettingsLink />}
    >
      {deleted ? (
        <View style={styles.card} testID="restore-card">
          <Text style={styles.cardText}>
            {t('couple.restore.body', {
              name: deleted.name,
              time: formatDateTime(new Date(deleted.restoreUntil), formattingLocale),
            })}
          </Text>
          <Button
            title={t('couple.restore.button')}
            onPress={() => void restore(deleted)}
            loading={restoring}
            testID="restore-couple"
          />
        </View>
      ) : null}
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={t('onboarding.index.create')}
        icon="create"
        onPress={() => router.push(CREATE)}
        variant={deleted ? 'secondary' : 'primary'}
        disabled={restoring}
        testID="onboarding-create"
      />
      <Button
        title={t('onboarding.index.join')}
        icon="join"
        onPress={() => router.push(JOIN)}
        variant="secondary"
        disabled={restoring}
        testID="onboarding-join"
      />
    </CenteredScreen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      gap: 12,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.tint,
    },
    cardText: { fontSize: 16, color: colors.text },
  });
