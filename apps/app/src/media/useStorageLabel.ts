import { useTranslation } from 'react-i18next';

import { useAuth } from '@/auth';
import { partnerOf } from '@/couple';

import type { CoupleDrive } from './drive';

/** "Photos are kept in …": the app's storage, your Drive, or the Drive of the partner by name. */
export function useStorageLabel(drive: CoupleDrive | null | undefined): string {
  const { t } = useTranslation();
  const { user, couple } = useAuth();
  if (!drive) return t('drive.storage.app');
  if (drive.connectedBy === user?.id) return t('drive.storage.driveYou');
  const partner = couple ? partnerOf(couple, user?.id) : null;
  const name =
    partner && partner.id === drive.connectedBy && partner.display_name
      ? partner.display_name
      : t('drive.storage.someone');
  return t('drive.storage.drive', { name });
}
