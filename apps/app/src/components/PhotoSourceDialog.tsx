import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Dialog } from '@/components/Dialog';
import { Button, ErrorText } from '@/components/form';
import { ensureCameraPermission, type PhotoSource } from '@/media';

const LIBRARY: PhotoSource = 'library';
const CAMERA: PhotoSource = 'camera';
const IOS_MODAL_FADE_MS = 400;

interface Props {
  visible: boolean;
  onChoose: (source: PhotoSource) => void;
  onClose: () => void;
  /** Closed without choosing a source. */
  onCancel?: () => void;
  testID: string;
}

/** Asks "Take photo" or "Choose from gallery"; checks the camera permission first. */
export function PhotoSourceDialog({ visible, onChoose, onClose, onCancel, testID }: Props) {
  const { t } = useTranslation();
  const [denied, setDenied] = useState(false);
  const [checking, setChecking] = useState(false);

  function close() {
    setDenied(false);
    onClose();
    onCancel?.();
  }

  function choose(source: PhotoSource) {
    setDenied(false);
    onClose();
    // iOS cannot present the picker while this modal is still fading out.
    setTimeout(() => onChoose(source), Platform.OS === 'ios' ? IOS_MODAL_FADE_MS : 0);
  }

  async function takePhoto() {
    setChecking(true);
    const allowed = await ensureCameraPermission().catch(() => false);
    setChecking(false);
    if (allowed) choose(CAMERA);
    else setDenied(true);
  }

  return (
    <Dialog visible={visible} title={t('media.source.title')} onClose={close} testID={testID}>
      <Button
        title={t('media.source.camera')}
        onPress={() => void takePhoto()}
        loading={checking}
        testID={`${testID}-camera`}
      />
      <ErrorText>{denied ? t('media.errors.cameraDenied') : null}</ErrorText>
      <Button
        title={t('media.source.library')}
        onPress={() => choose(LIBRARY)}
        variant="secondary"
        disabled={checking}
        testID={`${testID}-library`}
      />
      <Button
        title={t('media.source.cancel')}
        onPress={close}
        variant="link"
        testID={`${testID}-cancel`}
      />
    </Dialog>
  );
}

/**
 * Where new photos come from. `open(onChoose, onCancel)` shows the source dialog on a phone;
 * on web there is no camera choice, so it chooses the gallery (the file chooser) directly.
 * `onCancel` runs when the dialog is closed without a choice.
 */
export function usePhotoSource(testID: string) {
  const [visible, setVisible] = useState(false);
  const pending = useRef<((source: PhotoSource) => void) | null>(null);
  const cancelled = useRef<(() => void) | null>(null);

  const open = useCallback((onChoose: (source: PhotoSource) => void, onCancel?: () => void) => {
    if (Platform.OS === 'web') {
      onChoose(LIBRARY);
      return;
    }
    pending.current = onChoose;
    cancelled.current = onCancel ?? null;
    setVisible(true);
  }, []);

  const dialog = (
    <PhotoSourceDialog
      visible={visible}
      onChoose={(source) => pending.current?.(source)}
      onClose={() => setVisible(false)}
      onCancel={() => cancelled.current?.()}
      testID={testID}
    />
  );

  return { open, dialog };
}
