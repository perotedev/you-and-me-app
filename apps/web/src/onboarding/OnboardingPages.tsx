import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import {
  chapterKindKey,
  COUPLE_NAME_MAX_LENGTH,
  COUPLE_STAGES,
  coupleFormErrorKey,
  createCoupleSchema,
  formatDateTime,
  inviteCodeSchema,
  type CoupleErrorKey,
  type CoupleStage,
} from 'shared';

import { useAuth } from '@/auth/AuthProvider';
import { DateField, KindChips, TextField } from '@/components/form/fields';
import {
  acceptInvite,
  createCouple,
  fetchDeletedCouple,
  restoreCouple,
  type DeletedCouple,
} from '@/couple/actions';
import { clearPendingCode, loadPendingCode } from '@/couple/pendingCode';
import { numberLocale } from '@/i18n';

import { GateScreen } from './GateScreen';

export const CREATE_PATH = '/create';
export const JOIN_PATH = '/join';
const HOME = '/';
const CODE_MAX_LENGTH = 20;
const CODE_FIELD = 'invite-code';

function ErrorLine({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-sm font-semibold text-accent">
      {error}
    </p>
  ) : null;
}

function BackLink() {
  const { t } = useTranslation();
  return (
    <Link to={HOME} className="text-center text-sm font-semibold text-accent">
      {t('onboarding.back')}
    </Link>
  );
}

/** Without a couple: create a space, join one with a code, or restore a deleted one. */
export function OnboardingPage() {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const [deleted, setDeleted] = useState<DeletedCouple | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<CoupleErrorKey | null>(null);

  // Arrived through an invite link: go straight to joining, pre-filled.
  useEffect(() => {
    if (loadPendingCode()) void navigate(JOIN_PATH, { replace: true });
  }, [navigate]);

  // A space this person deleted less than 24 hours ago can still be restored.
  useEffect(() => {
    let active = true;
    void fetchDeletedCouple().then((space) => {
      if (active) setDeleted(space);
    });
    return () => {
      active = false;
    };
  }, []);

  async function restore(space: DeletedCouple) {
    setRestoring(true);
    setError(null);
    const result = await restoreCouple(space.id);
    if (result.error) {
      setError(result.error);
      setRestoring(false);
      // Too late or no longer this person's: the card has nothing left to offer.
      if (result.error !== 'couple.errors.generic') setDeleted(await fetchDeletedCouple());
      return;
    }
    // With a couple again, the gates move on to the Home.
    await auth?.refresh();
  }

  return (
    <GateScreen title={t('onboarding.index.title')} subtitle={t('onboarding.index.subtitle')}>
      {deleted ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-tint p-4">
          <p className="text-ink">
            {t('couple.restore.body', {
              name: deleted.name,
              time: formatDateTime(new Date(deleted.restoreUntil), numberLocale()),
            })}
          </p>
          <button
            type="button"
            className="btn justify-center"
            disabled={restoring}
            onClick={() => void restore(deleted)}
          >
            {t('couple.restore.button')}
          </button>
        </div>
      ) : null}
      <ErrorLine error={error && t(error)} />
      <Link to={CREATE_PATH} className={`${deleted ? 'btn-soft' : 'btn'} justify-center`}>
        {t('onboarding.index.create')}
      </Link>
      <Link to={JOIN_PATH} className="btn-soft justify-center">
        {t('onboarding.index.join')}
      </Link>
    </GateScreen>
  );
}

/** Stage choice on the Create page: a couple stage, or none (no first chapter). */
const NO_STAGE = 'none';
type StageChoice = CoupleStage | typeof NO_STAGE;

/**
 * The space's name and "Together since" date, and whether that date also starts a stage.
 * A first chapter is created only when the person chooses one.
 */
export function CreateCouplePage() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [name, setName] = useState('');
  // Empty on purpose: the person always picks the date.
  const [startedOn, setStartedOn] = useState('');
  const [stage, setStage] = useState<StageChoice>(NO_STAGE);
  const [errors, setErrors] = useState<{ name?: CoupleErrorKey; startedOn?: CoupleErrorKey }>({});
  const [error, setError] = useState<CoupleErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = createCoupleSchema.safeParse({
      name,
      startedOn,
      stage: stage === NO_STAGE ? undefined : stage,
    });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        const key = coupleFormErrorKey(issue.message);
        if (field === 'name') next.name ??= key;
        else if (field === 'startedOn') next.startedOn ??= key;
        else setError(key);
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    const { stage: chosen, ...details } = parsed.data;
    const result = await createCouple(details, chosen);
    if (result.error) {
      setBusy(false);
      setError(result.error);
      return;
    }
    // With a couple the gates move on to the Home.
    await auth?.refresh();
  }

  return (
    <GateScreen title={t('onboarding.create.title')}>
      <form className="flex flex-col gap-5" onSubmit={(event) => void onSubmit(event)} noValidate>
        <TextField
          label={t('couple.nameLabel')}
          placeholder={t('couple.namePlaceholder')}
          value={name}
          onChange={setName}
          max={COUPLE_NAME_MAX_LENGTH}
          error={errors.name && t(errors.name)}
          autoFocus
        />
        <DateField
          label={t('couple.startedOnLabel')}
          value={startedOn}
          onChange={setStartedOn}
          error={errors.startedOn && t(errors.startedOn)}
        />
        <KindChips
          label={t('onboarding.create.stageQuestion')}
          options={[
            { value: NO_STAGE, label: t('onboarding.create.noStage') },
            ...COUPLE_STAGES.map((value) => ({ value, label: t(chapterKindKey(value)) })),
          ]}
          value={stage}
          onChange={setStage}
        />
        <ErrorLine error={error && t(error)} />
        <button type="submit" className="btn justify-center" disabled={busy}>
          {t('onboarding.create.submit')}
        </button>
      </form>
      <BackLink />
    </GateScreen>
  );
}

/** Joins the partner's space with the invite code, pre-filled from an invite link. */
export function JoinCouplePage() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [code, setCode] = useState(() => loadPendingCode() ?? '');
  const [error, setError] = useState<CoupleErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = inviteCodeSchema.safeParse({ code });
    if (!parsed.success) {
      setError(coupleFormErrorKey(parsed.error.issues[0]?.message));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await acceptInvite(parsed.data.code);
    // The kept code has been answered either way.
    clearPendingCode();
    if (result.error) {
      setBusy(false);
      setError(result.error);
      return;
    }
    // With a couple the gates move on to the Home.
    await auth?.refresh();
  }

  return (
    <GateScreen title={t('onboarding.join.title')} subtitle={t('onboarding.join.subtitle')}>
      <form className="flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)} noValidate>
        <label htmlFor={CODE_FIELD} className="font-semibold text-ink">
          {t('onboarding.join.codeLabel')}
        </label>
        <input
          id={CODE_FIELD}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={CODE_MAX_LENGTH}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          autoFocus
          aria-invalid={Boolean(error)}
          className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-center font-display text-2xl tracking-widest text-ink uppercase outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
        <ErrorLine error={error && t(error)} />
        <button type="submit" className="btn justify-center" disabled={busy}>
          {t('onboarding.join.submit')}
        </button>
      </form>
      <BackLink />
    </GateScreen>
  );
}
