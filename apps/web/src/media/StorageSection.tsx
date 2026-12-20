import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBytes, SUPABASE_STORAGE_QUOTA_BYTES } from 'shared';

import { useAuth, type Couple } from '@/auth/AuthProvider';
import { Section } from '@/components/Section';
import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { numberLocale } from '@/i18n';

import { type CoupleDrive, disconnectDrive, startDriveConnection } from './drive';
import { StorageError } from './storage';
import { type DriveSpace, useStorage } from './useStorage';

const CONNECT = 'connect';
const DISCONNECT = 'disconnect';

/** The name of whoever connected the Drive, or "your partner" when it is unknown. */
function useOwnerName(drive: CoupleDrive | null, couple: Couple): string {
  const { t } = useTranslation();
  const name = couple.members.find((member) => member.id === drive?.connectedBy)?.display_name;
  return name?.trim() || t('drive.storage.someone');
}

/** A labelled bar of `used` out of `max` bytes, with its sentence below. */
function UsageBar({
  label,
  used,
  max,
  text,
}: {
  label: string;
  used: number;
  max: number;
  text: string;
}) {
  const percent = max > 0 ? Math.min(100, (used / max) * 100) : 100;
  return (
    <>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(used, max)}
        aria-valuetext={text}
        className="h-2 w-full overflow-hidden rounded-full bg-ink/10"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-muted">{text}</p>
    </>
  );
}

/** The connected Drive's space: sentence and bar, or the used space alone when unlimited. */
function DriveSpaceView({
  space,
  mine,
  owner,
}: {
  space: DriveSpace;
  mine: boolean;
  owner: string;
}) {
  const { t } = useTranslation();
  const locale = numberLocale();
  const used = formatBytes(space.usage, locale);
  const text =
    space.limit === null
      ? mine
        ? t('web.storage.driveUsedYou', { used })
        : t('web.storage.driveUsed', { name: owner, used })
      : mine
        ? t('web.storage.driveUsageYou', { used, limit: formatBytes(space.limit, locale) })
        : t('web.storage.driveUsage', {
            name: owner,
            used,
            limit: formatBytes(space.limit, locale),
          });
  return (
    <div className="flex flex-col gap-1.5">
      {space.limit === null ? (
        <p className="text-sm text-muted">{text}</p>
      ) : (
        <UsageBar
          label={t('web.storage.driveLabel')}
          used={space.usage}
          max={space.limit}
          text={text}
        />
      )}
      <p className="text-xs text-muted">{t('web.storage.driveShared')}</p>
    </div>
  );
}

/** Settings "Storage": where new photos go, the space used, and the Google Drive. */
export function StorageSection({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const userId = auth?.session?.user.id;
  const { drive, usage, driveSpace, refresh } = useStorage(couple.id);
  const owner = useOwnerName(drive ?? null, couple);
  const [dialog, setDialog] = useState<typeof CONNECT | typeof DISCONNECT | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const isConnector = Boolean(drive && userId && drive.connectedBy === userId);
  const destination = !drive
    ? t('drive.storage.app')
    : isConnector
      ? t('drive.storage.driveYou')
      : t('drive.storage.drive', { name: owner });

  const locale = numberLocale();
  const usageText =
    usage === undefined
      ? ''
      : t('moments.usage', {
          used: formatBytes(usage, locale),
          quota: formatBytes(SUPABASE_STORAGE_QUOTA_BYTES, locale),
        });

  function close() {
    if (busy) return;
    setDialog(null);
    setError(null);
  }

  // Runs inside the tap, so the browser lets the Google tab open.
  async function connect() {
    setBusy(true);
    setError(null);
    try {
      await startDriveConnection();
      setDialog(null);
      setWaiting(true);
    } catch (failure) {
      setError(
        failure instanceof StorageError && failure.code === 'already_connected'
          ? t('drive.storage.errors.alreadyConnected')
          : t('drive.storage.errors.connect'),
      );
      void refresh();
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setError(null);
    try {
      await disconnectDrive();
      setDialog(null);
      await refresh();
    } catch {
      setError(t('drive.storage.errors.disconnect'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title={t('drive.storage.title')}>
      {drive === undefined ? (
        <div className="skeleton h-5 w-4/5 rounded-md" aria-hidden="true" />
      ) : (
        <p className="text-ink">{destination}</p>
      )}

      {drive ? (
        driveSpace === undefined ? (
          <div className="flex flex-col gap-1.5" aria-hidden="true">
            <div className="skeleton h-2 w-full rounded-full" />
            <div className="skeleton h-4 w-2/3 rounded-md" />
          </div>
        ) : driveSpace ? (
          <DriveSpaceView space={driveSpace} mine={isConnector} owner={owner} />
        ) : null
      ) : null}

      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-semibold text-muted">{t('web.storage.usageLabel')}</p>
        {usage === undefined ? (
          <>
            <div className="skeleton h-2 w-full rounded-full" aria-hidden="true" />
            <div className="skeleton h-4 w-1/2 rounded-md" aria-hidden="true" />
          </>
        ) : (
          <UsageBar
            label={t('web.storage.usageLabel')}
            used={usage}
            max={SUPABASE_STORAGE_QUOTA_BYTES}
            text={usageText}
          />
        )}
      </div>

      {drive === null ? (
        <div className="flex flex-col items-start gap-2">
          {waiting ? (
            <p className="text-sm text-muted">{t('drive.storage.connectWaiting')}</p>
          ) : null}
          <button
            type="button"
            className="btn-soft"
            onClick={() => {
              setError(null);
              setDialog(CONNECT);
            }}
          >
            {t('drive.storage.connect')}
          </button>
        </div>
      ) : null}
      {isConnector ? (
        <button
          type="button"
          className="self-start px-2 text-sm font-semibold text-accent"
          onClick={() => {
            setError(null);
            setDialog(DISCONNECT);
          }}
        >
          {t('drive.storage.disconnect')}
        </button>
      ) : null}

      {dialog === CONNECT ? (
        <ConfirmDialog
          title={t('drive.storage.connectTitle')}
          body={t('drive.storage.connectBody')}
          confirmLabel={t('drive.storage.connectConfirm')}
          cancelLabel={t('drive.storage.cancel')}
          busy={busy}
          error={error}
          onConfirm={() => void connect()}
          onCancel={close}
        />
      ) : null}
      {dialog === DISCONNECT ? (
        <ConfirmDialog
          title={t('drive.storage.disconnectTitle')}
          body={t('drive.storage.disconnectBody')}
          confirmLabel={t('drive.storage.disconnectConfirm')}
          cancelLabel={t('drive.storage.cancel')}
          busy={busy}
          error={error}
          onConfirm={() => void disconnect()}
          onCancel={close}
        />
      ) : null}
    </Section>
  );
}
