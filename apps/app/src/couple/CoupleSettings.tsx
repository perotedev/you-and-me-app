import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { formatDate, type CoupleErrorKey } from 'shared';

import { useAuth } from '@/auth';
import { dateFromIso } from '@/components/dates';
import { Dialog } from '@/components/Dialog';
import { Button, ErrorText } from '@/components/form';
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
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<CoupleErrorKey | null>(null);

  const partner = partnerOf(couple, user?.id);

  async function onLeave() {
    setLeaving(true);
    setLeaveError(null);
    const result = await leaveCouple(couple.id);
    if (result.error) {
      setLeaving(false);
      setLeaveError(result.error);
      return;
    }
    await refreshCouple();
    setLeaving(false);
    // Without a couple, home leads to onboarding.
    router.replace(HOME);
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
          onPress={() => setEditing(true)}
          variant="secondary"
          testID="couple-edit"
        />
      </View>

      {confirmingLeave ? (
        <View style={styles.confirm} testID="leave-confirm">
          <Text style={styles.confirmTitle}>{t('couple.leave.title')}</Text>
          <Text style={styles.text}>
            {partner
              ? t('couple.leave.bodyPartner', { name: partner.display_name })
              : t('couple.leave.bodyLast')}
          </Text>
          <ErrorText>{leaveError && t(leaveError)}</ErrorText>
          <Button
            title={partner ? t('couple.leave.confirm') : t('couple.leave.confirmDelete')}
            onPress={() => void onLeave()}
            loading={leaving}
            testID="leave-confirm-button"
          />
          <Button
            title={t('couple.cancel')}
            onPress={() => {
              setConfirmingLeave(false);
              setLeaveError(null);
            }}
            variant="link"
            testID="leave-cancel"
          />
        </View>
      ) : (
        <Button
          title={t('couple.leave.button')}
          onPress={() => setConfirmingLeave(true)}
          variant="link"
          testID="couple-leave"
        />
      )}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { gap: 12, marginTop: 16 },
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
    confirm: {
      gap: 12,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.error,
    },
    confirmTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  });
