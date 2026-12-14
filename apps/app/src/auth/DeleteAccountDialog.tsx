import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { matchesConfirmWord } from 'shared';

import { Dialog } from '@/components/Dialog';
import { Button, ErrorText, Field } from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

import { deleteAccount, leaveDeletedAccount } from './deleteAccount';

interface Props {
  visible: boolean;
  /** The partner who keeps the space, or null when the person is alone or has no couple. */
  partnerName: string | null;
  onClose: () => void;
}

/**
 * Asks before deleting the account: says what will be deleted and enables the button only
 * once the confirmation word of the active language is typed.
 */
export function DeleteAccountDialog({ visible, partnerName, onClose }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const router = useRouter();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const word = t('account.delete.word');
  const ready = matchesConfirmWord(typed, word);

  function close() {
    if (busy) return;
    setTyped('');
    setError(null);
    onClose();
  }

  async function confirm() {
    if (!ready) return;
    setBusy(true);
    setError(null);
    if (await deleteAccount()) {
      await leaveDeletedAccount(router);
      return;
    }
    setBusy(false);
    setError(t('account.errors.deleteFailed'));
  }

  return (
    <Dialog
      visible={visible}
      title={t('account.delete.title')}
      onClose={close}
      testID="delete-account-dialog"
    >
      <Text style={styles.body}>
        {partnerName
          ? t('account.delete.bodyPartner', { name: partnerName })
          : t('account.delete.bodyAlone')}
      </Text>
      <Field
        label={t('account.delete.prompt', { word })}
        value={typed}
        onChangeText={setTyped}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!busy}
        testID="delete-account-word"
      />
      <ErrorText>{error}</ErrorText>
      <Button
        title={t('account.delete.confirm')}
        onPress={() => void confirm()}
        disabled={!ready}
        loading={busy}
        testID="delete-account-confirm"
      />
      <Button
        title={t('account.cancel')}
        onPress={close}
        variant="link"
        testID="delete-account-cancel"
      />
    </Dialog>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    body: { fontSize: 16, color: colors.text },
  });
