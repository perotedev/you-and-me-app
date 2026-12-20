import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  authErrorKey,
  emailSchema,
  formErrorKey,
  otpCodeSchema,
  type AuthErrorKey,
  type FormErrorKey,
} from 'shared';

import { FadeIn } from '@/components/bits/FadeIn';
import { FloatingHearts } from '@/components/bits/FloatingHearts';
import { i18n } from '@/i18n';
import { supabase } from '@/lib/supabase';

/** The full logo without the app icon's box (`branding/.../09_Web_PWA`). */
const LOGO = '/brand/logo.png';
const RESEND_SECONDS = 60;
type ErrorKey = AuthErrorKey | FormErrorKey;

const CALLBACK_PATH = '/auth/callback';
const CODE_PATTERN = '[0-9]*';

const callbackUrl = () => `${window.location.origin}${CALLBACK_PATH}`;

/** E-mail code or Google, with the same accounts as the app. */
export function SignInPage() {
  const { t } = useTranslation();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<ErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendLink(address: string): Promise<ErrorKey | null> {
    if (!supabase) return 'auth.errors.generic';
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: address,
      options: {
        emailRedirectTo: callbackUrl(),
        shouldCreateUser: true,
        data: { locale: i18n.language },
      },
    });
    return sendError ? authErrorKey(sendError.code) : null;
  }

  async function onSend(event: React.FormEvent) {
    event.preventDefault();
    const parsed = emailSchema.safeParse({ email });
    if (!parsed.success) {
      setError(formErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    setBusy(true);
    setError(null);
    const sendError = await sendLink(parsed.data.email);
    setBusy(false);
    if (sendError) {
      setError(sendError);
      return;
    }
    setSentTo(parsed.data.email);
    setCode('');
    setStep('code');
    setCooldown(RESEND_SECONDS);
  }

  async function onResend() {
    setBusy(true);
    const sendError = await sendLink(sentTo);
    setBusy(false);
    setError(sendError);
    if (!sendError) setCooldown(RESEND_SECONDS);
  }

  async function onVerify(event: React.FormEvent) {
    event.preventDefault();
    const parsed = otpCodeSchema.safeParse({ code });
    if (!parsed.success) {
      setError(formErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: sentTo,
      token: parsed.data.code,
      type: 'email',
    });
    setBusy(false);
    // On success the session changes and the router leaves this screen.
    if (verifyError) setError(authErrorKey(verifyError.code));
  }

  async function onGoogle() {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    // No scopes: Supabase asks Google only for openid, e-mail and profile.
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl() },
    });
    if (oauthError) {
      setBusy(false);
      setError(authErrorKey(oauthError.code));
    }
  }

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <FloatingHearts variant="screen" />
      <FadeIn>
        <div className="card relative p-7">
          <img src={LOGO} alt={t('branding.logo')} className="brand-logo mx-auto w-32" />
          {step === 'email' ? (
            <>
              <h1 className="mt-4 text-center font-display text-4xl font-bold text-ink">
                {t('web.signIn.title')}
              </h1>
              <p className="mt-2 text-center text-muted">{t('web.signIn.subtitle')}</p>
              <form className="mt-6 flex flex-col gap-3" onSubmit={(event) => void onSend(event)}>
                <label className="text-sm font-semibold text-ink" htmlFor="email">
                  {t('auth.signIn.emailLabel')}
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  className="rounded-2xl border border-line bg-white px-4 py-3 text-ink outline-none focus:border-accent"
                  placeholder={t('auth.signIn.emailPlaceholder')}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button type="submit" className="btn justify-center" disabled={busy}>
                  {t('auth.signIn.sendLink')}
                </button>
              </form>
              <p className="my-4 text-center text-sm text-muted">{t('auth.signIn.or')}</p>
              <button
                type="button"
                className="btn-soft w-full justify-center"
                disabled={busy}
                onClick={() => void onGoogle()}
              >
                {t('auth.signIn.continueWithGoogle')}
              </button>
            </>
          ) : (
            <>
              <h1 className="mt-4 text-center font-display text-3xl font-bold text-ink">
                {t('auth.checkInbox.title')}
              </h1>
              <p className="mt-2 text-center text-muted">
                {t('auth.checkInbox.body', { email: sentTo })}
              </p>
              <form className="mt-6 flex flex-col gap-3" onSubmit={(event) => void onVerify(event)}>
                <label className="text-sm font-semibold text-ink" htmlFor="code">
                  {t('auth.checkInbox.codeLabel')}
                </label>
                <input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern={CODE_PATTERN}
                  maxLength={6}
                  className="rounded-2xl border border-line bg-white px-4 py-3 text-center text-2xl tracking-[0.4em] text-ink outline-none focus:border-accent"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                />
                <p className="text-xs text-muted">{t('web.signIn.codeHint')}</p>
                <button type="submit" className="btn justify-center" disabled={busy}>
                  {t('auth.checkInbox.verify')}
                </button>
              </form>
              <div className="mt-4 flex flex-col items-center gap-2 text-sm">
                <button
                  type="button"
                  className="font-semibold text-accent disabled:text-muted"
                  disabled={busy || cooldown > 0}
                  onClick={() => void onResend()}
                >
                  {cooldown > 0
                    ? t('auth.checkInbox.resendIn', { seconds: cooldown })
                    : t('auth.checkInbox.resend')}
                </button>
                <button
                  type="button"
                  className="text-muted"
                  onClick={() => {
                    setError(null);
                    setStep('email');
                  }}
                >
                  {t('auth.checkInbox.changeEmail')}
                </button>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-tint px-4 py-3 text-sm text-accent">
              {t(error)}
            </p>
          )}
        </div>
      </FadeIn>
    </div>
  );
}
