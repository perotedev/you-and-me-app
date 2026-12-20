import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  coupleFormErrorKey,
  formatDate,
  formatInviteCode,
  inviteEmailSchema,
  type CoupleErrorKey,
} from 'shared';

import { useAuth, type Couple } from '@/auth/AuthProvider';
import { TextField } from '@/components/form/fields';
import { appLocale, numberLocale } from '@/i18n';

import {
  cancelInvite,
  createInvite,
  inviteLinkBase,
  sendInviteEmail,
  type CreatedInvite,
} from './actions';

type Busy = 'create' | 'email' | 'cancel' | 'share' | null;
const LONG = 'long';
const COPIED_MS = 2500;

/**
 * Invites the partner, as in the app: create a code to share or copy, or send it by e-mail.
 * A new code is shown only once; afterwards the pending invite shows without its code.
 */
export function InvitePanel({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<CoupleErrorKey | null>(null);
  const [error, setError] = useState<CoupleErrorKey | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [copied, setCopied] = useState(false);
  const pending = created ? null : couple.pendingInvite;
  const date = (iso: string) => formatDate(new Date(iso), LONG, numberLocale());
  const linkOf = (invite: CreatedInvite) => `${inviteLinkBase()}${invite.code}`;

  async function onCreate() {
    setBusy('create');
    setError(null);
    const result = await createInvite(couple.id);
    setBusy(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setCreated(result.data);
  }

  async function onSendEmail(event: React.FormEvent) {
    event.preventDefault();
    const parsed = inviteEmailSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError(coupleFormErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    setEmailError(null);
    setError(null);
    setBusy('email');
    const result = await sendInviteEmail(couple.id, parsed.data.email, appLocale());
    setBusy(null);
    if (result.error) {
      setError(result.error);
      // The invite exists even if the e-mail failed: show its code to share instead.
      if (result.invite) setCreated(result.invite);
      return;
    }
    setCreated(result.data);
    setEmail('');
    await auth?.refresh();
  }

  async function onShare(invite: CreatedInvite) {
    const link = linkOf(invite);
    const message = t('invite.share.message', {
      code: formatInviteCode(invite.code),
      link,
      date: date(invite.expiresAt),
    });
    setBusy('share');
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ text: message });
      } else {
        await navigator.clipboard.writeText(message);
        setCopied(true);
        setTimeout(() => setCopied(false), COPIED_MS);
      }
    } catch {
      // Closing the share sheet is not an error.
    } finally {
      setBusy(null);
    }
  }

  async function onCancel() {
    setBusy('cancel');
    setError(null);
    const result = await cancelInvite(couple.id);
    setBusy(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setCreated(null);
    await auth?.refresh();
  }

  const shareLabel =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'
      ? t('invite.share.button')
      : t('web.invite.copy');

  return (
    <section className="card flex flex-col gap-4 p-5" aria-labelledby="invite-title">
      <h2 id="invite-title" className="font-display text-2xl font-bold text-ink">
        {t('invite.title')}
      </h2>
      {couple.hasFormerPartner ? (
        <p className="pill w-fit py-1 text-sm">{t('invite.reservedNote')}</p>
      ) : null}

      {created ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-tint p-4">
          {created.email ? (
            <p className="text-ink">{t('invite.sent', { email: created.email })}</p>
          ) : null}
          <p className="text-sm font-semibold text-muted">{t('invite.codeLabel')}</p>
          <p className="font-display text-3xl font-bold tracking-widest text-ink select-all">
            {formatInviteCode(created.code)}
          </p>
          <p className="text-sm font-semibold text-muted">{t('invite.linkLabel')}</p>
          <p className="text-sm break-all text-ink select-all">{linkOf(created)}</p>
          <p className="text-sm text-muted">
            {t('invite.expires', { date: date(created.expiresAt) })}
          </p>
          <p className="text-sm text-muted">{t('invite.codeOnce')}</p>
          <button
            type="button"
            className="btn w-fit"
            disabled={busy !== null}
            onClick={() => void onShare(created)}
          >
            {shareLabel}
          </button>
          <p role="status" className="text-sm text-muted">
            {copied ? t('web.invite.copied') : null}
          </p>
        </div>
      ) : pending ? (
        <p className="text-ink">
          {pending.email
            ? t('invite.pendingTo', { email: pending.email, date: date(pending.expiresAt) })
            : t('invite.pending', { date: date(pending.expiresAt) })}
        </p>
      ) : (
        <p className="text-muted">{t('invite.subtitle')}</p>
      )}

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => void onSendEmail(event)}
        noValidate
      >
        <TextField
          label={t('invite.emailLabel')}
          placeholder={t('invite.emailPlaceholder')}
          value={email}
          onChange={setEmail}
          error={emailError && t(emailError)}
          type="email"
        />
        <button type="submit" className="btn-soft justify-center" disabled={busy !== null}>
          {t('invite.sendEmail')}
        </button>
      </form>

      {error ? (
        <p role="alert" className="text-sm font-semibold text-accent">
          {t(error)}
        </p>
      ) : null}
      {pending || created ? <p className="text-sm text-muted">{t('invite.replaceNote')}</p> : null}
      <button
        type="button"
        className="btn justify-center"
        disabled={busy !== null}
        onClick={() => void onCreate()}
      >
        {pending || created ? t('invite.createNew') : t('invite.create')}
      </button>
      {pending || created ? (
        <button
          type="button"
          className="btn-soft justify-center"
          disabled={busy !== null}
          onClick={() => void onCancel()}
        >
          {t('invite.cancel')}
        </button>
      ) : null}
    </section>
  );
}
