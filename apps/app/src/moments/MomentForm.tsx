import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  LOCALE_NAMES,
  localToday,
  MOMENT_DESCRIPTION_MAX_LENGTH,
  MOMENT_PLACE_MAX_LENGTH,
  MOMENT_TITLE_MAX_LENGTH,
  momentFormErrorKey,
  momentSchema,
  SUPPORTED_LOCALES,
  type AppLocale,
  type MomentErrorKey,
  type MomentValues,
} from 'shared';

import { DateField } from '@/components/DateField';
import { Field } from '@/components/form';
import { KindPicker } from '@/story';
import { type Palette, useThemedStyles } from '@/theme';

type FieldName = 'title' | 'happenedOn' | 'endedOn' | 'place' | 'description';
type FieldErrors = Partial<Record<FieldName, MomentErrorKey>>;
const FIELDS: readonly string[] = ['title', 'happenedOn', 'endedOn', 'place', 'description'];

/** What the form starts with: empty for a new moment, the moment's values when editing. */
export interface MomentFormInitial {
  title: string;
  happenedOn: string;
  endedOn: string | null;
  place: string | null;
  description: string | null;
  language: AppLocale;
}

/** A new moment's starting values: the given date (today by default), in the given language. */
export function emptyMoment(
  language: AppLocale,
  happenedOn: string = localToday(),
): MomentFormInitial {
  return {
    title: '',
    happenedOn,
    endedOn: null,
    place: null,
    description: null,
    language,
  };
}

/** The moment form's state and validation, shared by the new and edit screens. */
export function useMomentForm(initial: MomentFormInitial) {
  const [title, setTitle] = useState(initial.title);
  const [happenedOn, setHappenedOn] = useState(initial.happenedOn);
  const [isPeriod, setIsPeriod] = useState(initial.endedOn !== null);
  const [endedOn, setEndedOn] = useState(initial.endedOn ?? initial.happenedOn);
  const [place, setPlace] = useState(initial.place ?? '');
  const [description, setDescription] = useState(initial.description ?? '');
  const [language, setLanguage] = useState<AppLocale>(initial.language);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  /** Checks the fields with the shared rules; returns the values to save, or null (errors shown). */
  function validate(): MomentValues | null {
    const parsed = momentSchema.safeParse({
      title,
      happenedOn,
      endedOn: isPeriod ? endedOn : null,
      place,
      description,
      language,
    });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        if (FIELDS.includes(field) && !errors[field as FieldName]) {
          errors[field as FieldName] = momentFormErrorKey(issue.message);
        }
      }
      setFieldErrors(errors);
      return null;
    }
    setFieldErrors({});
    return parsed.data;
  }

  return {
    values: { title, happenedOn, isPeriod, endedOn, place, description, language },
    set: {
      setTitle,
      setHappenedOn,
      setIsPeriod,
      setEndedOn,
      setPlace,
      setDescription,
      setLanguage,
    },
    fieldErrors,
    validate,
  };
}

export type MomentForm = ReturnType<typeof useMomentForm>;

interface Props {
  form: MomentForm;
  /** Fields become read-only (after a new moment is saved and only photos remain). */
  locked?: boolean;
}

/** The moment's fields: title, date or period, place, description and language. */
export function MomentFields({ form, locked = false }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { values, set, fieldErrors } = form;

  return (
    <>
      <Field
        label={t('moments.form.titleLabel')}
        value={values.title}
        onChangeText={set.setTitle}
        error={fieldErrors.title && t(fieldErrors.title)}
        maxLength={MOMENT_TITLE_MAX_LENGTH + 1}
        editable={!locked}
        testID="moment-title-input"
      />
      <DateField
        label={values.isPeriod ? t('moments.form.startLabel') : t('moments.form.dateLabel')}
        value={values.happenedOn}
        onChange={set.setHappenedOn}
        error={fieldErrors.happenedOn && t(fieldErrors.happenedOn)}
        testID="moment-date-input"
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: values.isPeriod, disabled: locked }}
        disabled={locked}
        onPress={() => set.setIsPeriod((value) => !value)}
        style={styles.toggle}
        testID="moment-period-toggle"
      >
        <View style={[styles.box, values.isPeriod && styles.boxChecked]} />
        <Text style={styles.toggleLabel}>{t('moments.form.periodToggle')}</Text>
      </Pressable>
      {values.isPeriod ? (
        <DateField
          label={t('moments.form.endLabel')}
          value={values.endedOn}
          onChange={set.setEndedOn}
          error={fieldErrors.endedOn && t(fieldErrors.endedOn)}
          testID="moment-end-input"
        />
      ) : null}
      <Field
        label={t('moments.form.placeLabel')}
        value={values.place}
        onChangeText={set.setPlace}
        error={fieldErrors.place && t(fieldErrors.place)}
        maxLength={MOMENT_PLACE_MAX_LENGTH + 1}
        editable={!locked}
        testID="moment-place-input"
      />
      <Field
        label={t('moments.form.descriptionLabel')}
        value={values.description}
        onChangeText={set.setDescription}
        error={fieldErrors.description && t(fieldErrors.description)}
        maxLength={MOMENT_DESCRIPTION_MAX_LENGTH + 1}
        multiline
        numberOfLines={4}
        editable={!locked}
        testID="moment-description-input"
      />
      <KindPicker
        label={t('moments.form.languageLabel')}
        kinds={SUPPORTED_LOCALES}
        value={values.language}
        onChange={(value) => {
          if (!locked) set.setLanguage(value);
        }}
        nameOf={(value) => LOCALE_NAMES[value]}
        testID="moment-language"
      />
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
    box: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: colors.border },
    boxChecked: { borderColor: colors.primary, backgroundColor: colors.primary },
    toggleLabel: { fontSize: 16, color: colors.text },
  });
