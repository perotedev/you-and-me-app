import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AVATAR_BUCKET,
  chapterKindKey,
  COUPLE_NAME_MAX_LENGTH,
  coupleDetailsSchema,
  coupleFormErrorKey,
  displayNameSchema,
  formatDate,
  formErrorKey,
  GENDERS,
  LOCALE_NAMES,
  matchesConfirmWord,
  parseGender,
  SUPPORTED_LOCALES,
  type Gender,
  type LocaleChoice,
  type Tables,
} from 'shared';

import { canInvite, useAuth, type Couple } from '@/auth/AuthProvider';
import { deleteAccount, leaveDeletedAccount } from '@/auth/deleteAccount';
import { signOut } from '@/auth/signOut';
import { Avatar } from '@/components/Avatar';
import { FadeIn } from '@/components/bits/FadeIn';
import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { DateField, TextField } from '@/components/form/fields';
import { languageChoice, numberLocale, setLanguageChoice } from '@/i18n';
import {
  canPromptInstall,
  isIos,
  isIosSafari,
  isStandalone,
  promptInstall,
  subscribeInstall,
} from '@/lib/install';
import { leaveCouple, setCounterStart, updateCouple } from '@/couple/actions';
import { InvitePanel } from '@/couple/InvitePanel';
import { useCoupleData } from '@/data/useCoupleData';
import { useSignedUrls } from '@/data/useSignedUrls';
import { dateFromIso } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import {
  currentSubscription,
  pushSupport,
  sendTest,
  turnOff,
  turnOn,
  type TestResult,
} from '@/push/push';

import { prepareProfilePhoto, removeProfilePhoto, setProfilePhoto } from '@/profile/photo';
import { CropDialog } from '@/profile/CropDialog';
import { Section } from '@/components/Section';
import { disconnectDrive, fetchDrives } from '@/media/drive';
import { StorageError } from '@/media/storage';
import { StorageSection } from '@/media/StorageSection';
import type { CropFractions } from '@/profile/crop';

function InstallCard() {
  const { t } = useTranslation();
  const canPrompt = useSyncExternalStore(subscribeInstall, canPromptInstall);
  const installed = useSyncExternalStore(subscribeInstall, isStandalone);

  let body: React.ReactNode;
  if (installed) {
    body = <p className="text-ink">{t('web.install.installed')}</p>;
  } else if (isIos()) {
    body = isIosSafari() ? (
      <>
        <p className="font-semibold text-ink">{t('web.install.iosTitle')}</p>
        <ol className="list-decimal space-y-1 pl-5 text-ink">
          <li>{t('web.install.iosStep1')}</li>
          <li>{t('web.install.iosStep2')}</li>
          <li>{t('web.install.iosStep3')}</li>
        </ol>
      </>
    ) : (
      <p className="text-ink">{t('web.install.iosNotSafari')}</p>
    );
  } else if (canPrompt) {
    body = (
      <button type="button" className="btn w-fit" onClick={() => void promptInstall()}>
        {t('web.install.button')}
      </button>
    );
  } else {
    body = <p className="text-ink">{t('web.install.otherBrowser')}</p>;
  }

  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="font-display text-2xl font-bold text-ink">{t('web.install.title')}</h2>
      {!installed && <p className="text-muted">{t('web.install.hint')}</p>}
      {body}
    </section>
  );
}

type PushState = 'checking' | 'on' | 'off' | 'denied';

function testMessage(result: TestResult, t: ReturnType<typeof useTranslation>['t']): string {
  if (result === 'too-soon') return t('web.push.tooSoon');
  if (result === 'not-configured') return t('web.push.notConfigured');
  if (result === 'error') return t('web.error');
  return t('web.push.sent', { count: result.sent });
}

/** "Notifications on this device": the celebration reminders and the test, in Celebrations. */
function DeviceNotifications({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const support = pushSupport();
  const [state, setState] = useState<PushState>('checking');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (support !== 'ok') return;
    let active = true;
    void currentSubscription().then((subscription) => {
      if (!active) return;
      if (Notification.permission === 'denied') setState('denied');
      else setState(subscription ? 'on' : 'off');
    });
    return () => {
      active = false;
    };
  }, [support]);

  async function onToggle() {
    setBusy(true);
    setMessage(null);
    if (state === 'on') {
      await turnOff();
      setState('off');
    } else {
      const result = await turnOn(couple.id);
      if (result === 'error') setMessage(t('web.error'));
      else setState(result);
    }
    setBusy(false);
  }

  async function onTest() {
    setBusy(true);
    setMessage(testMessage(await sendTest(), t));
    setBusy(false);
  }

  let body: React.ReactNode;
  if (support === 'not-configured')
    body = <p className="text-ink">{t('web.push.notConfigured')}</p>;
  else if (support === 'install-first')
    body = <p className="text-ink">{t('web.push.installFirst')}</p>;
  else if (support === 'unsupported')
    body = <p className="text-ink">{t('web.push.unsupported')}</p>;
  else if (state === 'checking') body = <div className="skeleton h-12 rounded-2xl" />;
  else if (state === 'denied') body = <p className="text-ink">{t('web.push.denied')}</p>;
  else {
    body = (
      <>
        <p className="text-ink">{state === 'on' ? t('web.push.on') : t('web.push.off')}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={state === 'on' ? 'btn-soft' : 'btn'}
            disabled={busy}
            onClick={() => void onToggle()}
          >
            {state === 'on' ? t('web.push.turnOff') : t('web.push.turnOn')}
          </button>
          {state === 'on' && (
            <button type="button" className="btn" disabled={busy} onClick={() => void onTest()}>
              {t('web.push.sendTest')}
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <span>
        <span className="block font-semibold text-ink">
          {t('settings.celebrations.notifications')}
        </span>
        <span className="block text-sm text-muted">
          {t('settings.celebrations.notificationsHint')}
        </span>
      </span>
      {body}
      {message && (
        <p role="status" className="rounded-2xl bg-tint px-4 py-3 text-sm text-accent">
          {message}
        </p>
      )}
    </div>
  );
}

const INPUT =
  'rounded-2xl border border-line bg-white px-4 py-3 text-ink outline-none focus:border-accent';
const NAME_FIELD = 'display-name';
const GENDER_KEYS = {
  male: 'appearance.male',
  female: 'appearance.female',
  other: 'appearance.other',
} as const satisfies Record<Gender, string>;

/** The profile fields the preview may change; the rest stays in the app. */
type ProfileChanges = Partial<
  Pick<
    Tables<'profiles'>,
    'display_name' | 'gender' | 'celebrate_monthiversary' | 'celebration_email'
  >
>;

/** Saves the member's own profile row, as the app does, then reloads it. */
function useSaveProfile() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  async function save(changes: ProfileChanges): Promise<boolean> {
    const userId = auth?.session?.user.id;
    if (!supabase || !userId) return false;
    setBusy(true);
    const { error } = await supabase.from('profiles').update(changes).eq('id', userId);
    if (!error) await auth.refresh();
    setBusy(false);
    return error === null;
  }
  return { save, busy };
}

/** The space's name and "Together since", editable by both members. */
function SpaceSection({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const [name, setName] = useState(couple.name);
  const [startedOn, setStartedOn] = useState(couple.startedOn);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const changed = name.trim() !== couple.name || startedOn !== couple.startedOn;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const parsed = coupleDetailsSchema.safeParse({ name, startedOn });
    if (!parsed.success) {
      setFailed(true);
      setMessage(t(coupleFormErrorKey(parsed.error.issues[0]?.message)));
      return;
    }
    setBusy(true);
    const result = await updateCouple(couple.id, parsed.data);
    if (!result.error) await auth?.refresh();
    setBusy(false);
    setFailed(result.error !== null);
    setMessage(result.error ? t(result.error) : t('web.settings.saved'));
  }

  return (
    <Section title={t('web.settings.space.title')}>
      <form className="flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)} noValidate>
        <TextField
          label={t('couple.nameLabel')}
          value={name}
          onChange={setName}
          max={COUPLE_NAME_MAX_LENGTH}
        />
        <DateField label={t('couple.startedOnLabel')} value={startedOn} onChange={setStartedOn} />
        <button type="submit" className="btn w-fit" disabled={busy || !changed}>
          {t('couple.save')}
        </button>
        {message ? (
          <p role="status" className={`text-sm ${failed ? 'text-accent' : 'text-muted'}`}>
            {message}
          </p>
        ) : null}
      </form>
      <LeaveCouple couple={couple} />
    </Section>
  );
}

/**
 * "Leave the couple" with its confirmation. The member's own Drive is disconnected first, so
 * its access is also revoked at Google (the server only forgets the token when leaving).
 */
function LeaveCouple({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const userId = auth?.session?.user.id;
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Whether the member has their own Drive in this space; null while unknown. */
  const [hasDrive, setHasDrive] = useState<boolean | null>(null);
  const partner = couple.members.find((member) => member.id !== userId);
  const someone = t('drive.storage.someone');
  const partnerName =
    partner?.display_name.trim() || someone.charAt(0).toLocaleUpperCase() + someone.slice(1);

  function open() {
    setError(null);
    setHasDrive(null);
    setAsking(true);
    void fetchDrives(couple.id).then((drives) =>
      setHasDrive(drives ? drives.some((drive) => drive.connectedBy === userId) : null),
    );
  }

  function close() {
    if (busy) return;
    setAsking(false);
  }

  async function onLeave() {
    setBusy(true);
    setError(null);
    // Read again: the Drive may have been connected or disconnected meanwhile.
    const drives = await fetchDrives(couple.id);
    if (drives?.some((drive) => drive.connectedBy === userId)) {
      try {
        await disconnectDrive();
      } catch (failure) {
        if (!(failure instanceof StorageError && failure.code === 'not_connected')) {
          setBusy(false);
          setError(t('couple.errors.generic'));
          return;
        }
      }
    }
    const result = await leaveCouple(couple.id);
    if (result.error) {
      setBusy(false);
      setError(t(result.error));
      return;
    }
    // A full load drops the couple's data kept in memory and shows onboarding.
    window.location.replace('/');
  }

  const body = [
    partner ? t('couple.leave.bodyPartner', { name: partnerName }) : t('couple.leave.bodyLast'),
    hasDrive ? t('couple.leave.drive') : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <button
        type="button"
        className="w-fit text-sm font-semibold text-accent underline-offset-4 hover:underline"
        onClick={open}
      >
        {t('couple.leave.button')}
      </button>
      {asking ? (
        <ConfirmDialog
          title={t('couple.leave.title')}
          body={body}
          confirmLabel={partner ? t('couple.leave.confirm') : t('couple.leave.confirmDelete')}
          cancelLabel={t('account.cancel')}
          busy={busy}
          error={error}
          onConfirm={() => void onLeave()}
          onCancel={close}
        />
      ) : null}
    </>
  );
}

/** The member's own photo: add or change (centre square, 512 px), or remove after asking. */
function ProfilePhoto() {
  const { t } = useTranslation();
  const auth = useAuth();
  const profile = auth?.profile ?? undefined;
  const userId = auth?.session?.user.id;
  const path = profile?.avatar_path ?? null;
  const avatar = useSignedUrls(AVATAR_BUCKET, path ? [path] : []);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** A picked photo waiting in the crop step. */
  const [picked, setPicked] = useState<File | null>(null);
  const hasPhoto = Boolean(profile?.avatar_path ?? profile?.avatar_url);

  async function run(work: () => Promise<void>): Promise<boolean> {
    setBusy(true);
    setFailed(false);
    try {
      await work();
      await auth?.refresh();
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onUse(file: File, crop: CropFractions) {
    if (!userId) return;
    const saved = await run(async () =>
      setProfilePhoto(userId, path, await prepareProfilePhoto(file, crop)),
    );
    if (saved) setPicked(null);
  }

  async function onRemove() {
    if (!userId) return;
    if (await run(() => removeProfilePhoto(userId, path))) setConfirming(false);
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar
        profile={profile}
        url={path ? avatar.urls.get(path) : undefined}
        ready={avatar.ready}
      />
      <div className="flex flex-col items-start gap-1">
        <button
          type="button"
          className="btn-soft"
          disabled={busy || !userId}
          aria-busy={busy}
          onClick={() => input.current?.click()}
        >
          {hasPhoto ? t('profile.changePhoto') : t('profile.addPhoto')}
        </button>
        {hasPhoto ? (
          <button
            type="button"
            className="px-2 text-sm font-semibold text-accent"
            disabled={busy}
            onClick={() => {
              setFailed(false);
              setConfirming(true);
            }}
          >
            {t('profile.removePhoto')}
          </button>
        ) : null}
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) {
              setFailed(false);
              setPicked(file);
            }
          }}
        />
      </div>
      {failed && !confirming && !picked ? (
        <p role="alert" className="text-sm font-semibold text-accent">
          {t('profile.errors.photoFailed')}
        </p>
      ) : null}
      {picked ? (
        <CropDialog
          file={picked}
          busy={busy}
          error={failed ? t('profile.errors.photoFailed') : null}
          onUse={(crop) => void onUse(picked, crop)}
          onCancel={() => {
            setFailed(false);
            setPicked(null);
          }}
        />
      ) : null}
      {confirming ? (
        <ConfirmDialog
          title={t('profile.removePhotoTitle')}
          body={t('profile.removePhotoBody')}
          confirmLabel={t('profile.confirmRemove')}
          cancelLabel={t('profile.cancel')}
          busy={busy}
          error={failed ? t('profile.errors.photoFailed') : null}
          onConfirm={() => void onRemove()}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </div>
  );
}

function ProfileSection() {
  const { t } = useTranslation();
  const auth = useAuth();
  const { save, busy } = useSaveProfile();
  const current = auth?.profile?.display_name ?? '';
  const [name, setName] = useState(current);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const parsed = displayNameSchema.safeParse({ displayName: name });
    if (!parsed.success) {
      setFailed(true);
      setMessage(t(formErrorKey(parsed.error.issues[0]?.message)));
      return;
    }
    const ok = await save({ display_name: parsed.data.displayName });
    setFailed(!ok);
    setMessage(ok ? t('web.settings.saved') : t('profile.errors.nameFailed'));
  }

  return (
    <Section title={t('profile.title')}>
      <ProfilePhoto />
      <form className="flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)}>
        <label className="text-sm font-semibold text-ink" htmlFor={NAME_FIELD}>
          {t('profile.nameLabel')}
        </label>
        <input
          id={NAME_FIELD}
          className={INPUT}
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" className="btn w-fit" disabled={busy || name.trim() === current}>
          {t('profile.save')}
        </button>
        {message ? (
          <p role="status" className={`text-sm ${failed ? 'text-accent' : 'text-muted'}`}>
            {message}
          </p>
        ) : null}
      </form>
    </Section>
  );
}

function Choice({
  selected,
  onSelect,
  disabled = false,
  lang,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  lang?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      lang={lang}
      disabled={disabled}
      onClick={onSelect}
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-ink transition-colors ${
        selected ? 'border-accent bg-tint' : 'border-line bg-white'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-4 w-4 rounded-full border-2 ${selected ? 'border-accent bg-accent' : 'border-line'}`}
      />
      {children}
    </button>
  );
}

function LanguageSection() {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<LocaleChoice>(languageChoice);
  const options: { value: LocaleChoice; label: string; lang?: string }[] = [
    { value: 'device', label: t('settings.language.useDevice') },
    // Language names stay in their own language, whatever the active language is.
    ...SUPPORTED_LOCALES.map((locale) => ({
      value: locale,
      label: LOCALE_NAMES[locale],
      lang: locale,
    })),
  ];
  return (
    <Section title={t('settings.language.title')}>
      <div
        role="radiogroup"
        aria-label={t('settings.language.title')}
        className="flex flex-col gap-2"
      >
        {options.map((option) => (
          <Choice
            key={option.value}
            selected={option.value === choice}
            lang={option.lang}
            onSelect={() => {
              setChoice(option.value);
              setLanguageChoice(option.value);
            }}
          >
            {option.label}
          </Choice>
        ))}
      </div>
    </Section>
  );
}

/** What the Home counter counts from: "Together since" or one of the couple's chapters. */
function CounterSection({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const state = useCoupleData();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const chapters = state.status === 'ready' ? state.data.chapters : [];
  // A chosen chapter that was deleted counts as "Together since" (the server clears it too).
  const chosen = chapters.some((chapter) => chapter.id === couple.counterChapterId)
    ? couple.counterChapterId
    : null;
  const date = (iso: string) => formatDate(dateFromIso(iso), 'long', numberLocale());
  const newestFirst = [...chapters].sort((a, b) => b.startedOn.localeCompare(a.startedOn));

  async function choose(chapterId: string | null) {
    if (chapterId === chosen) return;
    setBusy(true);
    setFailed(false);
    const result = await setCounterStart(couple.id, chapterId);
    if (result.error) setFailed(true);
    else await auth?.refresh();
    setBusy(false);
  }

  return (
    <Section title={t('web.settings.counter.title')}>
      <p className="text-muted">{t('web.settings.counter.hint')}</p>
      <div
        role="radiogroup"
        aria-label={t('web.settings.counter.title')}
        className="flex flex-col gap-2"
      >
        <Choice selected={chosen === null} disabled={busy} onSelect={() => void choose(null)}>
          {t('web.settings.counter.together', { date: date(couple.startedOn) })}
        </Choice>
        {newestFirst.map((chapter) => (
          <Choice
            key={chapter.id}
            selected={chapter.id === chosen}
            disabled={busy}
            onSelect={() => void choose(chapter.id)}
          >
            <span className="flex flex-col">
              <span className="font-semibold">
                {chapter.title ?? t(chapterKindKey(chapter.kind))}
              </span>
              <span className="text-sm text-muted">
                {t('story.since', { date: date(chapter.startedOn) })}
              </span>
            </span>
          </Choice>
        ))}
      </div>
      {failed ? <p className="text-sm text-accent">{t('web.error')}</p> : null}
    </Section>
  );
}

function AppearanceSection() {
  const { t } = useTranslation();
  const auth = useAuth();
  const { save, busy } = useSaveProfile();
  const [failed, setFailed] = useState(false);
  const gender = parseGender(auth?.profile?.gender);
  return (
    <Section title={t('appearance.title')}>
      <p className="text-muted">{t('appearance.hint')}</p>
      <div role="radiogroup" aria-label={t('appearance.title')} className="flex flex-wrap gap-2">
        {GENDERS.map((value) => (
          <Choice
            key={value}
            selected={value === gender}
            disabled={busy}
            onSelect={() => {
              if (value !== gender) void save({ gender: value }).then((ok) => setFailed(!ok));
            }}
          >
            {t(GENDER_KEYS[value])}
          </Choice>
        ))}
      </div>
      {failed ? <p className="text-sm text-accent">{t('auth.errors.generic')}</p> : null}
    </Section>
  );
}

function Toggle({
  label,
  hint,
  value,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4">
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="mt-1 h-6 w-6 shrink-0 accent-[var(--accent)]"
        checked={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function CelebrationsSection({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const { save, busy } = useSaveProfile();
  const [failed, setFailed] = useState(false);
  const change = (changes: ProfileChanges) => void save(changes).then((ok) => setFailed(!ok));
  return (
    <Section title={t('settings.celebrations.title')}>
      <Toggle
        label={t('settings.celebrations.monthiversary')}
        hint={t('settings.celebrations.monthiversaryHint')}
        value={auth?.profile?.celebrate_monthiversary ?? true}
        disabled={busy}
        onChange={(value) => change({ celebrate_monthiversary: value })}
      />
      <Toggle
        label={t('settings.celebrations.email')}
        hint={t('settings.celebrations.emailHint')}
        value={auth?.profile?.celebration_email ?? true}
        disabled={busy}
        onChange={(value) => change({ celebration_email: value })}
      />
      <DeviceNotifications couple={couple} />
      {failed ? (
        <p className="text-sm text-accent">{t('settings.celebrations.saveError')}</p>
      ) : null}
    </Section>
  );
}

const DELETE_FIELD = 'delete-account-word';

function AccountSection({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const word = t('account.delete.word');
  // A partner without a name yet still keeps the space, so the text must say so.
  const hasPartner = couple.members.length > 1;
  const someone = t('drive.storage.someone');
  const partner =
    couple.members[1]?.display_name.trim() ||
    someone.charAt(0).toLocaleUpperCase() + someone.slice(1);

  function close() {
    if (busy) return;
    setAsking(false);
    setTyped('');
    setFailed(false);
  }

  async function onDelete() {
    setBusy(true);
    setFailed(false);
    if (!(await deleteAccount())) {
      setBusy(false);
      setFailed(true);
      return;
    }
    await leaveDeletedAccount();
    // A full load drops everything kept in memory for the deleted account.
    window.location.replace('/sign-in?deleted=1');
  }

  return (
    <Section title={t('account.title')}>
      <p className="text-ink">
        {t('account.signedInAs', { email: auth?.session?.user.email ?? '' })}
      </p>
      <button
        type="button"
        className="btn-soft w-full justify-center"
        onClick={() => void signOut()}
      >
        {t('account.signOut')}
      </button>
      <button
        type="button"
        className="w-fit self-center text-sm font-semibold text-accent underline-offset-4 hover:underline"
        onClick={() => setAsking(true)}
      >
        {t('account.delete.button')}
      </button>
      {asking ? (
        <ConfirmDialog
          title={t('account.delete.title')}
          body={
            hasPartner
              ? t('account.delete.bodyPartner', { name: partner })
              : t('account.delete.bodyAlone')
          }
          confirmLabel={t('account.delete.confirm')}
          cancelLabel={t('account.cancel')}
          busy={busy}
          confirmDisabled={!matchesConfirmWord(typed, word)}
          error={failed ? t('account.errors.deleteFailed') : null}
          onConfirm={() => void onDelete()}
          onCancel={close}
        >
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-ink" htmlFor={DELETE_FIELD}>
              {t('account.delete.prompt', { word })}
            </label>
            <input
              id={DELETE_FIELD}
              className={INPUT}
              autoComplete="off"
              autoCapitalize="characters"
              value={typed}
              disabled={busy}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        </ConfirmDialog>
      ) : null}
    </Section>
  );
}

/** The member's settings: profile, space, storage, celebrations, install help and account. */
export function SettingsPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  const sections = [
    // The profile always comes first (asked by the user).
    <ProfileSection key="profile" />,
    <SpaceSection key="space" couple={couple} />,
    <StorageSection key="storage" couple={couple} />,
    ...(canInvite(couple) ? [<InvitePanel key="invite" couple={couple} />] : []),
    <CounterSection key="counter" couple={couple} />,
    <LanguageSection key="language" />,
    <AppearanceSection key="appearance" />,
    <CelebrationsSection key="celebrations" couple={couple} />,
    <InstallCard key="install" />,
    <AccountSection key="account" couple={couple} />,
  ];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-4xl font-bold text-ink">{t('settings.title')}</h1>
      {sections.map((section, index) => (
        <FadeIn key={section.key} delay={Math.min(index, 4) * 0.04}>
          {section}
        </FadeIn>
      ))}
    </div>
  );
}
