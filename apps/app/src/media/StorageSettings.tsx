import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Skeleton } from '@/components/Skeleton';
import { Button, ErrorText } from '@/components/form';
import { type Palette, useThemedStyles } from '@/theme';

import { disconnectDrive, startDriveConnection, useCoupleDrive } from './drive';
import { StorageError } from './storage';
import { useStorageLabel } from './useStorageLabel';

const CONNECT = 'connect';
const DISCONNECT = 'disconnect';

/** Settings "Storage": where new photos go, and connecting or disconnecting a Google Drive. */
export function StorageSettings({ coupleId }: { coupleId: string }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { user } = useAuth();
  const { drive, refresh } = useCoupleDrive(coupleId);
  const label = useStorageLabel(drive);
  const [dialog, setDialog] = useState<typeof CONNECT | typeof DISCONNECT | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isConnector = drive?.connectedBy === user?.id;

  async function connect(): Promise<string | null> {
    try {
      await startDriveConnection();
      setDialog(null);
      setWaiting(true);
      await refresh();
      return null;
    } catch (failure) {
      return failure instanceof StorageError && failure.code === 'already_connected'
        ? t('drive.storage.errors.alreadyConnected')
        : t('drive.storage.errors.connect');
    }
  }

  async function disconnect(): Promise<string | null> {
    try {
      await disconnectDrive();
      setDialog(null);
      setError(null);
      await refresh();
      return null;
    } catch {
      return t('drive.storage.errors.disconnect');
    }
  }

  return (
    <View style={styles.section} testID="storage-settings">
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('drive.storage.title')}
      </Text>
      {drive === undefined ? (
        <View style={styles.statusSkeleton}>
          <Skeleton testID="storage-status-loading" />
        </View>
      ) : (
        <Text style={styles.text} testID="storage-status">
          {label}
        </Text>
      )}
      {drive === null ? (
        <>
          {waiting ? (
            <Text style={styles.muted} testID="storage-waiting">
              {t('drive.storage.connectWaiting')}
            </Text>
          ) : null}
          <Button
            title={t('drive.storage.connect')}
            icon="drive"
            variant="secondary"
            onPress={() => setDialog(CONNECT)}
            testID="storage-connect"
          />
        </>
      ) : null}
      {drive && isConnector ? (
        <Button
          title={t('drive.storage.disconnect')}
          icon="disconnect"
          variant="link"
          onPress={() => setDialog(DISCONNECT)}
          testID="storage-disconnect"
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
      <ConfirmDialog
        visible={dialog === CONNECT}
        title={t('drive.storage.connectTitle')}
        body={t('drive.storage.connectBody')}
        confirmTitle={t('drive.storage.connectConfirm')}
        cancelTitle={t('drive.storage.cancel')}
        onConfirm={connect}
        onClose={() => setDialog(null)}
        testID="storage-connect-dialog"
      />
      <ConfirmDialog
        visible={dialog === DISCONNECT}
        title={t('drive.storage.disconnectTitle')}
        body={t('drive.storage.disconnectBody')}
        confirmTitle={t('drive.storage.disconnectConfirm')}
        cancelTitle={t('drive.storage.cancel')}
        onConfirm={disconnect}
        onClose={() => setDialog(null)}
        testID="storage-disconnect-dialog"
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { gap: 8 },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
    },
    text: { fontSize: 16, color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
    statusSkeleton: { width: '80%', height: 20, borderRadius: 6, overflow: 'hidden' },
  });
