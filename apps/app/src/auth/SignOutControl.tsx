import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Button } from '@/components/form';

import { signOut } from './signOut';
import { type Palette, useThemedStyles } from '@/theme';

interface Props {
  testID: string;
}

/** "Sign out" that asks once, in a dialog, and warns that unsaved changes are lost. */
export function SignOutControl({ testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    await signOut(router);
    // The guards unmount this control once the session ends; this covers a failed call.
    setBusy(false);
    setConfirming(false);
  }

  return (
    <View>
      <Button
        title={t('account.signOut')}
        icon="signOut"
        onPress={() => setConfirming(true)}
        variant="secondary"
        testID={testID}
      />
      <Dialog
        visible={confirming}
        title={t('account.signOutConfirmTitle')}
        onClose={() => setConfirming(false)}
        testID={`${testID}-confirm`}
      >
        <Text style={styles.body}>{t('account.signOutConfirmBody')}</Text>
        <Button
          title={t('account.signOutConfirm')}
          onPress={() => void confirm()}
          loading={busy}
          testID={`${testID}-confirm-button`}
        />
        <Button
          title={t('account.cancel')}
          onPress={() => setConfirming(false)}
          variant="link"
          testID={`${testID}-cancel`}
        />
      </Dialog>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    body: { fontSize: 16, color: colors.text },
  });
