import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { formatDate } from 'shared';

import { useAuth } from '@/auth';
import { dateFromIso } from '@/components/dates';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Dialog } from '@/components/Dialog';
import { Button } from '@/components/form';
import { useLocale } from '@/i18n';

import { leaveCouple, updateCouple } from './actions';
import { CoupleDetailsForm } from './CoupleDetailsForm';
import { canInvite, partnerOf, type Couple } from './fetchCouple';
import { type Palette, useThemedStyles } from '@/theme';

const HOME = '/';

/** Settings › Couple: details with edit, the partner, inviting and leaving. */
export function CoupleSettings({ couple }: { couple: Couple }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const { user, refreshCouple } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmingLeave, setConfirmingLeave] = useState(false);

  const partner = partnerOf(couple, user?.id);

  async function onLeave(): Promise<string | null> {
    const result = await leaveCouple(couple.id);
    if (result.error) return t(result.error);
    await refreshCouple();
    setConfirmingLeave(false);
    // Without a couple, home leads to onboarding.
    router.replace(HOME);
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t('couple.title')}
      </Text>

      <Dialog
        visible={editing}
        title={t('couple.editTitle')}
        onClose={() => setEditing(false)}
        testID="couple-edit-dialog"
      >
        <CoupleDetailsForm
          initial={{ name: couple.name, startedOn: couple.startedOn }}
          submitTitle={t('couple.save')}
          onCancel={() => setEditing(false)}
          onSubmit={async (details) => {
            const result = await updateCouple(couple.id, details);
            if (!result.error) {
              await refreshCouple();
              setEditing(false);
            }
            return result.error;
          }}
        />
      </Dialog>

      <View style={styles.details}>
        <Text style={styles.name} testID="settings-couple-name">
          {couple.name}
        </Text>
        <Text style={styles.text}>
          {t('couple.startedOnValue', {
            date: formatDate(dateFromIso(couple.startedOn), 'long', formattingLocale),
          })}
        </Text>
        <Text style={styles.label}>{t('couple.partner')}</Text>
        <Text style={styles.text} testID="settings-partner">
          {partner
            ? partner.display_name
            : couple.hasFormerPartner
              ? t('couple.partnerLeftReinvite')
              : canInvite(couple)
                ? t('couple.noPartner')
                : t('couple.partnerLeft')}
        </Text>
        <Button
          title={t('couple.edit')}
          icon="edit"
          onPress={() => setEditing(true)}
          variant="secondary"
          testID="couple-edit"
        />
      </View>

      <Button
        title={t('couple.leave.button')}
        icon="leave"
        onPress={() => setConfirmingLeave(true)}
        variant="link"
        testID="couple-leave"
      />

      <ConfirmDialog
        visible={confirmingLeave}
        title={t('couple.leave.title')}
        body={
          partner
            ? t('couple.leave.bodyPartner', { name: partner.display_name })
            : t('couple.leave.bodyLast')
        }
        confirmTitle={partner ? t('couple.leave.confirm') : t('couple.leave.confirmDelete')}
        cancelTitle={t('couple.cancel')}
        onConfirm={onLeave}
        onClose={() => setConfirmingLeave(false)}
        testID="leave-confirm"
      />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { gap: 12 },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '600',
      textTransform: 'uppercase',
      color: colors.muted,
    },
    details: { gap: 8 },
    name: { fontSize: 20, fontWeight: '600', color: colors.text },
    text: { fontSize: 16, color: colors.text },
    label: { fontSize: 14, fontWeight: '600', color: colors.muted, marginTop: 4 },
  });
