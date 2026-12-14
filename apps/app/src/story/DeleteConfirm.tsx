import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import type { StoryErrorKey } from 'shared';

import { Button, ErrorText } from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

interface Props {
  buttonTitle: string;
  title: string;
  body: string;
  /** Deletes; returns an error key to show, or null on success. */
  onConfirm: () => Promise<StoryErrorKey | null>;
  testID: string;
}

/** A delete button that asks for confirmation inline before deleting. */
export function DeleteConfirm({ buttonTitle, title, body, onConfirm, testID }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<StoryErrorKey | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    const result = await onConfirm();
    setBusy(false);
    setError(result);
  }

  if (!confirming) {
    return (
      <Button
        title={buttonTitle}
        icon="delete"
        onPress={() => setConfirming(true)}
        variant="link"
        testID={testID}
      />
    );
  }

  return (
    <View style={styles.confirm} testID={`${testID}-confirm`}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={t('story.form.confirmDelete')}
        onPress={() => void confirm()}
        loading={busy}
        testID={`${testID}-confirm-button`}
      />
      <Button
        title={t('story.form.cancel')}
        onPress={() => {
          setConfirming(false);
          setError(null);
        }}
        variant="link"
        testID={`${testID}-cancel`}
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    confirm: {
      gap: 12,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.error,
    },
    title: { fontSize: 18, fontWeight: '600', color: colors.text },
    body: { fontSize: 16, color: colors.text },
  });
