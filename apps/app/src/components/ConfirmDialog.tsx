import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Button, ErrorText } from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

interface Props {
  visible: boolean;
  title: string;
  body: string;
  confirmTitle: string;
  cancelTitle: string;
  /** Runs the action; returns an error text to show, or null when done (the caller closes). */
  onConfirm: () => Promise<string | null>;
  onClose: () => void;
  testID: string;
}

/** A dialog that asks before a destructive action and shows its error if it fails. */
export function ConfirmDialog({
  visible,
  title,
  body,
  confirmTitle,
  cancelTitle,
  onConfirm,
  onClose,
  testID,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    const result = await onConfirm();
    setBusy(false);
    setError(result);
  }

  function close() {
    if (busy) return;
    setError(null);
    onClose();
  }

  return (
    <Dialog visible={visible} title={title} onClose={close} testID={testID}>
      <Text style={styles.body}>{body}</Text>
      <ErrorText>{error}</ErrorText>
      <Button
        title={confirmTitle}
        onPress={() => void confirm()}
        loading={busy}
        testID={`${testID}-confirm`}
      />
      <Button title={cancelTitle} onPress={close} variant="link" testID={`${testID}-cancel`} />
    </Dialog>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    body: { fontSize: 16, color: colors.text },
  });
