import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import {
  authErrorKey,
  emailSchema,
  formErrorKey,
  otpCodeSchema,
  type AuthErrorKey,
  type FormErrorKey,
} from 'shared';

import { signInWithGoogle } from '@/auth';
import { Card } from '@/components/Card';
import { Dialog } from '@/components/Dialog';
import { Button, ErrorText, Field } from '@/components/form';
import { useLocale } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { type Palette, useThemedStyles } from '@/theme';

/** Matches the server's minimum interval between e-mails (`max_frequency`). */
const RESEND_SECONDS = 60;
const CALLBACK_PATH = 'auth/callback';
const LOGO = require('../../../assets/images/logo.webp') as number;

type ErrorKey = AuthErrorKey | FormErrorKey;

export default function SignInScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { locale } = useLocale();
  // Set once by the account deletion, which lands here.
  const { deleted } = useLocalSearchParams<{ deleted?: string }>();
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [emailError, setEmailError] = useState<ErrorKey | null>(null);
  const [codeError, setCodeError] = useState<ErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<AuthErrorKey | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendLink(address: string): Promise<ErrorKey | null> {
    if (!supabase) return 'auth.errors.generic';
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: {
        emailRedirectTo: Linking.createURL(CALLBACK_PATH),
        shouldCreateUser: true,
        // Only stored when the account is created; it picks the e-mail language.
        data: { locale },
      },
    });
    return error ? authErrorKey(error.code) : null;
  }

  async function onSend() {
    const parsed = emailSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError(formErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    setBusy(true);
    setEmailError(null);
    const error = await sendLink(parsed.data.email);
    setBusy(false);
    if (error) {
      setEmailError(error);
      return;
    }
    setSentTo(parsed.data.email);
    setCode('');
    setCodeError(null);
    setStep('code');
    setCooldown(RESEND_SECONDS);
  }

  async function onResend() {
    setBusy(true);
    const error = await sendLink(sentTo);
    setBusy(false);
    setCodeError(error);
    if (!error) setCooldown(RESEND_SECONDS);
  }

  async function onGoogle() {
    setGoogleBusy(true);
    setGoogleError(null);
    const error = await signInWithGoogle();
    setGoogleBusy(false);
    setGoogleError(error);
  }

  function onChangeEmail() {
    setStep('email');
  }

  async function onVerify() {
    const parsed = otpCodeSchema.safeParse({ code });
    if (!parsed.success) {
      setCodeError(formErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    if (!supabase) return;
    setBusy(true);
    setCodeError(null);
    const { error } = await supabase.auth.verifyOtp({
      email: sentTo,
      token: parsed.data.code,
      type: 'email',
    });
    setBusy(false);
    // On success the session changes and the route guards leave this screen.
    if (error) setCodeError(authErrorKey(error.code));
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <Dialog
        visible={deleted === '1'}
        title={t('account.deleted')}
        // Clearing the parameter shows the dialog only once, also after a reload on web.
        onClose={() => router.setParams({ deleted: undefined })}
        testID="account-deleted-dialog"
      >
        <Button
          title={t('account.deletedOk')}
          onPress={() => router.setParams({ deleted: undefined })}
          testID="account-deleted-ok"
        />
      </Dialog>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Image
          source={LOGO}
          accessibilityLabel={t('branding.logo')}
          contentFit="contain"
          style={styles.logo}
          testID="sign-in-logo"
        />
        <Card style={styles.card}>
          {step === 'email' ? (
            <>
              <Text style={styles.title}>{t('auth.signIn.title')}</Text>
              <Text style={styles.body}>{t('auth.signIn.subtitle')}</Text>
              <Field
                label={t('auth.signIn.emailLabel')}
                placeholder={t('auth.signIn.emailPlaceholder')}
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={() => void onSend()}
                error={emailError && t(emailError)}
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                inputMode="email"
                keyboardType="email-address"
                returnKeyType="send"
                testID="email-input"
              />
              <Button
                title={t('auth.signIn.sendLink')}
                icon="mail"
                onPress={() => void onSend()}
                loading={busy}
                testID="send-link"
              />
              <Text style={styles.or}>{t('auth.signIn.or')}</Text>
              <Button
                title={t('auth.signIn.continueWithGoogle')}
                icon="google"
                onPress={() => void onGoogle()}
                loading={googleBusy}
                disabled={busy}
                variant="secondary"
                testID="continue-with-google"
              />
              <ErrorText>{googleError && t(googleError)}</ErrorText>
            </>
          ) : (
            <>
              <Text style={styles.title}>{t('auth.checkInbox.title')}</Text>
              <Text style={styles.body}>{t('auth.checkInbox.body', { email: sentTo })}</Text>
              <Field
                label={t('auth.checkInbox.codeLabel')}
                value={code}
                onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
                onSubmitEditing={() => void onVerify()}
                error={codeError && t(codeError)}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                inputMode="numeric"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.code}
                testID="code-input"
              />
              <Button
                title={t('auth.checkInbox.verify')}
                onPress={() => void onVerify()}
                loading={busy}
                testID="verify-code"
              />
              <Button
                title={
                  cooldown > 0
                    ? t('auth.checkInbox.resendIn', { seconds: cooldown })
                    : t('auth.checkInbox.resend')
                }
                onPress={() => void onResend()}
                disabled={cooldown > 0 || busy}
                variant="secondary"
                testID="resend"
              />
              <Button
                title={t('auth.checkInbox.changeEmail')}
                onPress={onChangeEmail}
                variant="link"
                testID="change-email"
              />
            </>
          )}
          <Link href="/settings" style={styles.link}>
            {t('auth.signIn.language')}
          </Link>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    container: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      gap: 12,
    },
    logo: { width: 140, height: 140 },
    card: {
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
      gap: 14,
      alignItems: 'center',
      padding: 20,
    },
    title: { fontSize: 24, fontWeight: '700', color: colors.text, textAlign: 'center' },
    body: { fontSize: 15, color: colors.muted, textAlign: 'center' },
    or: { fontSize: 14, color: colors.muted },
    code: { fontSize: 24, letterSpacing: 8, textAlign: 'center' },
    link: { color: colors.primary, fontSize: 16, padding: 8 },
  });
