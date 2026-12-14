import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MILESTONE_NOTE_MAX_LENGTH,
  milestoneKindKey,
  milestoneSchema,
  STORY_TITLE_MAX_LENGTH,
  storyFormErrorKey,
  type MilestoneKind,
  type MilestoneValues,
  type StoryErrorKey,
} from 'shared';

import { DateField } from '@/components/DateField';
import { Field } from '@/components/form';

import { KindPicker } from './KindPicker';

type FieldErrors = {
  title?: StoryErrorKey;
  happenedOn?: StoryErrorKey;
  note?: StoryErrorKey;
};

export interface MilestoneFormInitial {
  kind: MilestoneKind;
  title: string | null;
  happenedOn: string;
  note: string | null;
}

/**
 * State and validation of a milestone's fields, shared by the milestone form and the quick
 * add. `validate` returns the values to save, or null after showing the errors.
 */
export function useMilestoneForm(initial: MilestoneFormInitial, kinds: readonly MilestoneKind[]) {
  const [kind, setKind] = useState<MilestoneKind>(initial.kind);
  const [name, setName] = useState(initial.title ?? '');
  const [happenedOn, setHappenedOn] = useState(initial.happenedOn);
  const [note, setNote] = useState(initial.note ?? '');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  /** An error not tied to a field (an invalid kind). */
  const [formError, setFormError] = useState<StoryErrorKey | null>(null);

  function validate(): MilestoneValues | null {
    setFormError(null);
    const parsed = milestoneSchema.safeParse({ kind, title: name, happenedOn, note });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'title' || field === 'happenedOn' || field === 'note') && !errors[field]) {
          errors[field] = storyFormErrorKey(issue.message);
        } else if (field === 'kind') {
          setFormError(storyFormErrorKey(issue.message));
        }
      }
      setFieldErrors(errors);
      return null;
    }
    setFieldErrors({});
    return parsed.data;
  }

  return {
    kinds,
    values: { kind, name, happenedOn, note },
    set: { kind: setKind, name: setName, happenedOn: setHappenedOn, note: setNote },
    fieldErrors,
    formError,
    validate,
  };
}

export type MilestoneForm = ReturnType<typeof useMilestoneForm>;

/** The milestone's type, name, date and note. */
export function MilestoneFields({ form }: { form: MilestoneForm }) {
  const { t } = useTranslation();
  const { kind } = form.values;
  const nameLabel =
    kind === 'custom' ? t('story.form.nameLabel') : t('story.form.nameOptionalLabel');
  const placeholder = kind === 'custom' ? undefined : t(milestoneKindKey(kind));

  return (
    <>
      <KindPicker
        label={t('story.milestoneForm.kindLabel')}
        kinds={form.kinds}
        value={kind}
        onChange={form.set.kind}
        nameOf={(entry) => t(milestoneKindKey(entry))}
        testID="milestone-kind"
      />
      <Field
        label={nameLabel}
        placeholder={placeholder}
        value={form.values.name}
        onChangeText={form.set.name}
        error={form.fieldErrors.title && t(form.fieldErrors.title)}
        maxLength={STORY_TITLE_MAX_LENGTH + 1}
        testID="milestone-name-input"
      />
      <DateField
        label={t('story.milestoneForm.dateLabel')}
        value={form.values.happenedOn}
        onChange={form.set.happenedOn}
        error={form.fieldErrors.happenedOn && t(form.fieldErrors.happenedOn)}
        testID="milestone-date-input"
      />
      <Field
        label={t('story.milestoneForm.noteLabel')}
        value={form.values.note}
        onChangeText={form.set.note}
        error={form.fieldErrors.note && t(form.fieldErrors.note)}
        maxLength={MILESTONE_NOTE_MAX_LENGTH + 1}
        multiline
        numberOfLines={3}
        testID="milestone-note-input"
      />
    </>
  );
}
