import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBytes, SUPABASE_STORAGE_QUOTA_BYTES } from 'shared';

import { useAuth, type Couple } from '@/auth/AuthProvider';
import { Section } from '@/components/Section';
import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { numberLocale } from '@/i18n';

import { disconnectDrive, startDriveConnection } from './drive';
import { StorageError } from './storage';
import { type DriveSpace, type DriveSpaces, useStorage } from './useStorage';

const CONNECT = 'connect';
const DISCONNECT = 'disconnect';

/** The partner (the other member), with a name to show; null while they have not joined. */
function usePartner(couple: Couple, userId: string | undefined) {
  const { t } = useTranslation();
  const partner = couple.members.find((member) => member.id !== userId);
  if (!partner) return null;
  return { id: partner.id, name: partner.display_name?.trim() || t('drive.storage.someone') };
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
    </div>
  );
}

/**
 * One member's Drive: its space (a placeholder while it loads), "connected" when the space
 * cannot be read, or "not connected".
 */
function DriveRow({
  connected,
  spaces,
  memberId,
  mine,
  name,
}: {
  connected: boolean;
  spaces: DriveSpaces | undefined;
  memberId: string;
  mine: boolean;
  name: string;
}) {
  const { t } = useTranslation();
  if (!connected) {
    return (
      <p className="text-sm text-muted">
        {mine ? t('web.storage.yourDriveOff') : t('web.storage.partnerDriveOff', { name })}
      </p>
    );
  }
  if (spaces === undefined) {
    return (
      <div className="flex flex-col gap-1.5" aria-hidden="true">
        <div className="skeleton h-2 w-full rounded-full" />
        <div className="skeleton h-4 w-2/3 rounded-md" />
      </div>
    );
  }
  const space = spaces[memberId];
  if (!space) {
    return (
      <p className="text-sm text-muted">
        {mine ? t('web.storage.yourDriveOn') : t('web.storage.partnerDriveOn', { name })}
      </p>
    );
  }
  return <DriveSpaceView space={space} mine={mine} owner={name} />;
}

/** Settings "Storage": where new photos go, the space used, and the Google Drive. */
export function StorageSection({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const userId = auth?.session?.user.id;
  const { drives, usage, spaces, refresh } = useStorage(couple.id);
  const partner = usePartner(couple, userId);
  const [dialog, setDialog] = useState<typeof CONNECT | typeof DISCONNECT | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const mineOn = Boolean(drives?.some((drive) => drive.connectedBy === userId));
  // A Drive connected by someone no longer in the couple counts as the partner's.
  const otherOn = Boolean(drives?.some((drive) => drive.connectedBy !== userId));
  const partnerName = partner?.name ?? t('drive.storage.someone');
  const destination =
    mineOn && otherOn
      ? t('web.storage.destBoth', { name: partnerName })
      : mineOn
        ? t('web.storage.destAllYou')
        : otherOn
          ? t('web.storage.destAll', { name: partnerName })
          : t('drive.storage.app');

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
          ? t('web.storage.alreadyConnected')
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
      {drives === undefined ? (
        <div className="skeleton h-5 w-4/5 rounded-md" aria-hidden="true" />
      ) : (
        <p className="text-ink">{destination}</p>
      )}

      {drives !== undefined && userId ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-start gap-2">
            <div className="w-full">
              <DriveRow
                connected={mineOn}
                spaces={spaces}
                memberId={userId}
                mine
                name={partnerName}
              />
            </div>
            {mineOn ? (
              <button
                type="button"
                className="px-2 text-sm font-semibold text-accent"
                onClick={() => {
                  setError(null);
                  setDialog(DISCONNECT);
                }}
              >
                {t('drive.storage.disconnect')}
              </button>
            ) : (
              <>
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
              </>
            )}
          </div>
          {partner ? (
            <DriveRow
              connected={drives.some((drive) => drive.connectedBy === partner.id)}
              spaces={spaces}
              memberId={partner.id}
              mine={false}
              name={partner.name}
            />
          ) : null}
          {drives.length > 0 ? (
            <p className="text-xs text-muted">{t('web.storage.driveShared')}</p>
          ) : null}
        </div>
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

      {dialog === CONNECT ? (
        <ConfirmDialog
          title={t('drive.storage.connectTitle')}
          body={t('web.storage.connectBody')}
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
          body={t('web.storage.disconnectBody')}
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
