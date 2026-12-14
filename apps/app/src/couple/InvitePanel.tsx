import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { formatDate, formatInviteCode, inviteEmailSchema, type CoupleErrorKey } from 'shared';

import { useAuth } from '@/auth';
import { Button, ErrorText, Field } from '@/components/form';
import { useLocale } from '@/i18n';

import {
  cancelInvite,
  createInvite,
  inviteLinkBase,
  sendInviteEmail,
  type CreatedInvite,
} from './actions';
import type { Couple } from './fetchCouple';
import { type Palette, useThemedStyles } from '@/theme';

type Busy = 'create' | 'email' | 'cancel' | 'share' | null;

/** The browser offers a share sheet only on some platforms; elsewhere the code is copied. */
const canShare =
  Platform.OS !== 'web' || (typeof navigator !== 'undefined' && 'share' in navigator);

/**
 * Invites the partner: create a code to share, or send it by e-mail. A new code is shown
 * only here, right after it is created; later only the pending status is visible.
 */
export function InvitePanel({ couple }: { couple: Couple }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { locale, formattingLocale } = useLocale();
  const { refreshCouple } = useAuth();
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<CoupleErrorKey | null>(null);
  const [error, setError] = useState<CoupleErrorKey | null>(null);
  const [busy, setBusy] = useState<Busy>(null);

  const date = (iso: string) => formatDate(new Date(iso), 'long', formattingLocale);
  const pending = couple.pendingInvite;
  // A pending invite that is not the one shown here was created earlier or elsewhere.
  const showPending = pending !== null && created === null;

  async function onCreate() {
    setBusy('create');
    setError(null);
    const result = await createInvite(couple.id);
    if (result.error) setError(result.error);
    else setCreated(result.data);
    await refreshCouple();
    setBusy(null);
  }

  async function onSendEmail() {
    const parsed = inviteEmailSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError('couple.errors.invalidEmail');
      return;
    }
    setEmailError(null);
    setError(null);
    setBusy('email');
    const result = await sendInviteEmail(couple.id, parsed.data.email, locale);
    if (result.error) {
      if (result.error === 'couple.errors.invalidEmail') setEmailError(result.error);
      else setError(result.error);
      // The invite exists even if the e-mail failed: show its code to share instead.
      if (result.invite) setCreated(result.invite);
    } else {
      setCreated(result.data);
      setEmail('');
    }
    await refreshCouple();
    setBusy(null);
  }

  async function onShare(invite: CreatedInvite) {
    setBusy('share');
    try {
      await Share.share({
        message: t('invite.share.message', {
          code: formatInviteCode(invite.code),
          link: inviteLinkBase() + invite.code,
          date: date(invite.expiresAt),
        }),
      });
    } catch {
      // Dismissed or not available: the code stays on screen.
    }
    setBusy(null);
  }

  async function onCancel() {
    setBusy('cancel');
    setError(null);
    const result = await cancelInvite(couple.id);
    if (result.error) setError(result.error);
    else setCreated(null);
    await refreshCouple();
    setBusy(null);
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title} accessibilityRole="header">
        {t('invite.title')}
      </Text>
      {couple.hasFormerPartner ? (
        <Text style={styles.body} testID="invite-reserved-note">
          {t('invite.reservedNote')}
        </Text>
      ) : null}

      {created ? (
        <View style={styles.codeBox}>
          {created.email ? (
            <Text style={styles.body}>{t('invite.sent', { email: created.email })}</Text>
          ) : null}
          <Text style={styles.label}>{t('invite.codeLabel')}</Text>
          <Text style={styles.code} selectable testID="invite-code">
            {formatInviteCode(created.code)}
          </Text>
          <Text style={styles.label}>{t('invite.linkLabel')}</Text>
          <Text style={styles.link} selectable testID="invite-link">
            {inviteLinkBase() + created.code}
          </Text>
          <Text style={styles.body}>{t('invite.expires', { date: date(created.expiresAt) })}</Text>
          <Text style={styles.note}>{t('invite.codeOnce')}</Text>
          {canShare ? (
            <Button
              title={t('invite.share.button')}
              icon="share"
              onPress={() => void onShare(created)}
              loading={busy === 'share'}
              testID="invite-share"
            />
          ) : null}
        </View>
      ) : showPending ? (
        <Text style={styles.body} testID="invite-pending">
          {pending.email
            ? t('invite.pendingTo', { email: pending.email, date: date(pending.expiresAt) })
            : t('invite.pending', { date: date(pending.expiresAt) })}
        </Text>
      ) : (
        <Text style={styles.body}>{t('invite.subtitle')}</Text>
      )}

      <ErrorText>{error && t(error)}</ErrorText>

      <Field
        label={t('invite.emailLabel')}
        placeholder={t('invite.emailPlaceholder')}
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => void onSendEmail()}
        error={emailError && t(emailError)}
        inputMode="email"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        testID="invite-email-input"
      />
      <Button
        title={t('invite.sendEmail')}
        icon="mail"
        onPress={() => void onSendEmail()}
        loading={busy === 'email'}
        disabled={busy !== null && busy !== 'email'}
        variant="secondary"
        testID="invite-send-email"
      />

      {pending || created ? <Text style={styles.note}>{t('invite.replaceNote')}</Text> : null}
      <Button
        title={pending || created ? t('invite.createNew') : t('invite.create')}
        icon="invite"
        onPress={() => void onCreate()}
        loading={busy === 'create'}
        disabled={busy !== null && busy !== 'create'}
        variant="secondary"
        testID="invite-create"
      />
      {pending ? (
        <Button
          title={t('invite.cancel')}
          onPress={() => void onCancel()}
          loading={busy === 'cancel'}
          disabled={busy !== null && busy !== 'cancel'}
          variant="link"
          testID="invite-cancel"
        />
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    panel: { gap: 12, alignSelf: 'stretch' },
    title: { fontSize: 18, fontWeight: '600', color: colors.text },
    body: { fontSize: 16, color: colors.text },
    note: { fontSize: 14, color: colors.muted },
    label: { fontSize: 14, fontWeight: '600', color: colors.muted },
    codeBox: {
      gap: 6,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    code: { fontSize: 28, fontWeight: '700', letterSpacing: 4, color: colors.text },
    link: { fontSize: 14, color: colors.primary },
  });
