import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, StyleSheet } from 'react-native';
import {
  chapterKindKey,
  COUPLE_NAME_MAX_LENGTH,
  COUPLE_STAGES,
  createCoupleSchema,
  coupleFormErrorKey,
  DEFAULT_COUPLE_STAGE,
  type CoupleDetailsInput,
  type CoupleErrorKey,
  type CoupleStage,
} from 'shared';

import { DateField } from '@/components/DateField';
import { Button, ErrorText, Field } from '@/components/form';
import { KindPicker } from '@/story/KindPicker';

interface Props {
  initial?: CoupleDetailsInput;
  submitTitle: string;
  /** Asks the relationship stage of the first chapter (only when creating a space). */
  withStage?: boolean;
  /**
   * Saves the validated details and the chosen stage (the default stage when the picker is
   * hidden); returns an error key to show, or null on success.
   */
  onSubmit: (details: CoupleDetailsInput, stage: CoupleStage) => Promise<CoupleErrorKey | null>;
  onCancel?: () => void;
}

type FieldErrors = { name?: CoupleErrorKey; startedOn?: CoupleErrorKey };

/** Name and start date of the couple, with the same rules on create and edit. */
export function CoupleDetailsForm({ initial, submitTitle, withStage, onSubmit, onCancel }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial?.name ?? '');
  const [startedOn, setStartedOn] = useState(initial?.startedOn ?? '');
  const [stage, setStage] = useState<CoupleStage>(DEFAULT_COUPLE_STAGE);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<CoupleErrorKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    const parsed = createCoupleSchema.safeParse({ name, startedOn, stage });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'name' || field === 'startedOn') && !errors[field]) {
          errors[field] = coupleFormErrorKey(issue.message);
        }
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    const { stage: chosen, ...details } = parsed.data;
    // The Expo form always has a stage chosen, so its spaces keep a first chapter.
    const result = await onSubmit(details, chosen ?? stage);
    setBusy(false);
    setError(result);
  }

  return (
    <View style={styles.form}>
      <Field
        label={t('couple.nameLabel')}
        placeholder={t('couple.namePlaceholder')}
        value={name}
        onChangeText={setName}
        error={fieldErrors.name && t(fieldErrors.name)}
        // One more than allowed, so an over-long paste shows the error instead of being cut.
        maxLength={COUPLE_NAME_MAX_LENGTH + 1}
        autoCapitalize="words"
        returnKeyType="next"
        testID="couple-name-input"
      />
      <DateField
        label={t('couple.startedOnLabel')}
        value={startedOn}
        onChange={setStartedOn}
        error={fieldErrors.startedOn && t(fieldErrors.startedOn)}
        testID="couple-started-on-input"
      />
      {withStage ? (
        <KindPicker
          label={t('onboarding.create.stageLabel')}
          kinds={COUPLE_STAGES}
          value={stage}
          onChange={setStage}
          nameOf={(kind) => t(chapterKindKey(kind))}
          testID="couple-stage"
        />
      ) : null}
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={submitTitle}
        onPress={() => void submit()}
        loading={busy}
        testID="couple-save"
      />
      {onCancel ? <Button title={t('couple.cancel')} onPress={onCancel} variant="link" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16, alignSelf: 'stretch' },
});
