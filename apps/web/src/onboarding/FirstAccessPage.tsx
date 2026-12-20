import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DISPLAY_NAME_MAX_LENGTH,
  displayNameSchema,
  formErrorKey,
  parseGender,
  type ProfileGender,
} from 'shared';

import { useAuth } from '@/auth/AuthProvider';
import { KindChips, TextField } from '@/components/form/fields';
import { supabase } from '@/lib/supabase';
import { applyPalette } from '@/theme';

import { GateScreen } from './GateScreen';

type Gender = NonNullable<ProfileGender>;
const GENDERS: readonly Gender[] = ['male', 'female', 'other'];
const GENDER_KEYS = {
  male: 'appearance.male',
  female: 'appearance.female',
  other: 'appearance.other',
} as const satisfies Record<Gender, string>;
const GENERIC = 'auth.errors.generic';
type NameError = ReturnType<typeof formErrorKey>;

/**
 * Asked once, before anything else, when the profile has no name or no style (gender):
 * the name is pre-filled when known (Google), the style is required. As in the app.
 */
export function FirstAccessPage() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [name, setName] = useState(auth?.profile?.display_name ?? '');
  const [gender, setGender] = useState<ProfileGender>(parseGender(auth?.profile?.gender));
  const [nameError, setNameError] = useState<NameError | null>(null);
  const [genderMissing, setGenderMissing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = displayNameSchema.safeParse({ displayName: name });
    setNameError(parsed.success ? null : formErrorKey(parsed.error.issues[0]?.message));
    setGenderMissing(gender === null);
    setFailed(false);
    const userId = auth?.session?.user.id;
    if (!parsed.success || gender === null || !supabase || !userId) return;
    setBusy(true);
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: parsed.data.displayName, gender })
      .eq('id', userId);
    if (error) {
      setBusy(false);
      setFailed(true);
      return;
    }
    // With a name and a style the gates move on to onboarding or the Home.
    await auth.refresh();
    setBusy(false);
  }

  return (
    <GateScreen
      title={t('auth.completeProfile.title')}
      subtitle={t('auth.completeProfile.subtitle')}
    >
      <form className="flex flex-col gap-5" onSubmit={(event) => void onSubmit(event)} noValidate>
        <TextField
          label={t('auth.completeProfile.nameLabel')}
          value={name}
          onChange={setName}
          max={DISPLAY_NAME_MAX_LENGTH}
          error={nameError && t(nameError)}
          autoFocus={!name}
        />
        <div className="flex flex-col gap-1.5">
          <KindChips
            label={t('appearance.stepLabel')}
            options={GENDERS.map((value) => ({ value, label: t(GENDER_KEYS[value]) }))}
            value={gender ?? ('' as Gender)}
            onChange={(value) => {
              setGender(value);
              setGenderMissing(false);
              // The colours follow the choice at once, before saving.
              applyPalette(value);
            }}
          />
          {genderMissing ? (
            <p role="alert" className="text-sm font-semibold text-accent">
              {t('appearance.required')}
            </p>
          ) : null}
        </div>
        {failed ? (
          <p role="alert" className="text-sm font-semibold text-accent">
            {t(GENERIC)}
          </p>
        ) : null}
        <button type="submit" className="btn justify-center" disabled={busy}>
          {t('auth.completeProfile.save')}
        </button>
      </form>
    </GateScreen>
  );
}
