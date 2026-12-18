import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDate } from 'shared';

import { DateField } from '@/components/DateField';
import { dateFromIso } from '@/components/dates';
import { Dialog } from '@/components/Dialog';
import { Button } from '@/components/form';
import { ICONS } from '@/components/icons';
import { useLocale } from '@/i18n';
import { type Palette, useTheme, useThemedStyles } from '@/theme';

import { type Chapter } from './data';
import { chapterName } from './names';
import { activeFilterCount, NO_FILTERS, type EntryType, type StoryFilters } from './search';

interface BarProps {
  query: string;
  onQuery: (query: string) => void;
  filters: StoryFilters;
  onFilters: (filters: StoryFilters) => void;
  chapters: Chapter[];
}

/**
 * The Story tab's search field, the Filters button (with the number of active filters),
 * and one removable chip per active filter.
 */
export function SearchBar({ query, onQuery, filters, onFilters, chapters }: BarProps) {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const [dialogOpen, setDialogOpen] = useState(false);
  const count = activeFilterCount(filters);
  const date = (iso: string) => formatDate(dateFromIso(iso), 'long', formattingLocale);

  const chips: { key: string; label: string; clear: Partial<StoryFilters> }[] = [];
  if (filters.from || filters.to) {
    let label: string;
    if (filters.from && filters.to) {
      label = t('story.search.chipRange', { from: date(filters.from), to: date(filters.to) });
    } else if (filters.from) {
      label = t('story.search.chipFrom', { date: date(filters.from) });
    } else {
      label = t('story.search.chipTo', { date: date(filters.to!) });
    }
    chips.push({ key: 'period', label, clear: { from: null, to: null } });
  }
  const chapter = chapters.find((entry) => entry.id === filters.chapterId);
  if (chapter) {
    chips.push({ key: 'chapter', label: chapterName(chapter, t), clear: { chapterId: null } });
  }
  if (filters.type) {
    chips.push({
      key: 'type',
      label: filters.type === 'moment' ? t('story.search.moments') : t('story.search.milestones'),
      clear: { type: null },
    });
  }
  if (filters.withPhotos) {
    chips.push({
      key: 'photos',
      label: t('story.search.withPhotos'),
      clear: { withPhotos: false },
    });
  }

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <View style={styles.inputBox}>
          <Ionicons name={ICONS.search} size={18} color={colors.muted} />
          <TextInput
            accessibilityLabel={t('story.search.label')}
            placeholder={t('story.search.placeholder')}
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={onQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.input}
            testID="story-search"
          />
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('story.search.clearText')}
              onPress={() => onQuery('')}
              hitSlop={8}
              testID="story-search-clear-text"
            >
              <Ionicons name={ICONS.close} size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            count > 0 ? t('story.search.filtersCount', { count }) : t('story.search.filters')
          }
          onPress={() => setDialogOpen(true)}
          style={[styles.filtersButton, count > 0 && styles.filtersActive]}
          testID="story-filters"
        >
          <Ionicons
            name={ICONS.filters}
            size={18}
            color={count > 0 ? colors.white : colors.primary}
          />
          <Text style={[styles.filtersText, count > 0 && styles.filtersTextActive]}>
            {count > 0 ? t('story.search.filtersCount', { count }) : t('story.search.filters')}
          </Text>
        </Pressable>
      </View>
      {chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((chip) => (
            <Pressable
              key={chip.key}
              accessibilityRole="button"
              accessibilityLabel={t('story.search.removeFilter', { name: chip.label })}
              onPress={() => onFilters({ ...filters, ...chip.clear })}
              style={styles.chip}
              testID={`story-filter-chip-${chip.key}`}
            >
              <Text style={styles.chipText}>{chip.label}</Text>
              <Ionicons name={ICONS.close} size={14} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      ) : null}
      {dialogOpen ? (
        <FiltersDialog
          initial={filters}
          chapters={chapters}
          onApply={(next) => {
            onFilters(next);
            setDialogOpen(false);
          }}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </View>
  );
}

interface DialogProps {
  initial: StoryFilters;
  chapters: Chapter[];
  onApply: (filters: StoryFilters) => void;
  onClose: () => void;
}

/** Period, chapter, type and "with photos", applied together. */
function FiltersDialog({ initial, chapters, onApply, onClose }: DialogProps) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [draft, setDraft] = useState<StoryFilters>(initial);
  const [error, setError] = useState<string | null>(null);
  const set = (changes: Partial<StoryFilters>) => {
    setError(null);
    setDraft((current) => ({ ...current, ...changes }));
  };

  function apply() {
    if (draft.from && draft.to && draft.to < draft.from) {
      setError(t('moments.errors.invalidPeriod'));
      return;
    }
    onApply(draft);
  }

  const types: { value: EntryType | null; label: string }[] = [
    { value: null, label: t('story.search.all') },
    { value: 'moment', label: t('story.search.moments') },
    { value: 'milestone', label: t('story.search.milestones') },
  ];

  return (
    <Dialog
      visible
      title={t('story.search.filters')}
      onClose={onClose}
      testID="story-filters-dialog"
    >
      <Text style={styles.groupTitle}>{t('story.search.period')}</Text>
      <DateField
        label={t('story.search.from')}
        value={draft.from ?? ''}
        onChange={(from) => set({ from: from || null })}
        testID="story-filter-from"
      />
      <DateField
        label={t('story.search.to')}
        value={draft.to ?? ''}
        onChange={(to) => set({ to: to || null })}
        error={error}
        testID="story-filter-to"
      />
      {draft.from || draft.to ? (
        <Button
          title={t('story.search.clearDates')}
          variant="link"
          onPress={() => set({ from: null, to: null })}
          testID="story-filter-clear-dates"
        />
      ) : null}

      {chapters.length > 0 ? (
        <>
          <Text style={styles.groupTitle}>{t('story.search.chapter')}</Text>
          <View style={styles.options}>
            <Option
              label={t('story.search.anyChapter')}
              selected={draft.chapterId === null}
              onPress={() => set({ chapterId: null })}
              testID="story-filter-chapter-any"
            />
            {chapters.map((chapter) => (
              <Option
                key={chapter.id}
                label={chapterName(chapter, t)}
                selected={draft.chapterId === chapter.id}
                onPress={() => set({ chapterId: chapter.id })}
                testID={`story-filter-chapter-${chapter.id}`}
              />
            ))}
          </View>
        </>
      ) : null}

      <Text style={styles.groupTitle}>{t('story.search.type')}</Text>
      <View style={styles.options}>
        {types.map((type) => (
          <Option
            key={type.value ?? 'all'}
            label={type.label}
            selected={draft.type === type.value}
            onPress={() => set({ type: type.value })}
            testID={`story-filter-type-${type.value ?? 'all'}`}
          />
        ))}
      </View>

      <View style={styles.options}>
        <Option
          label={t('story.search.withPhotos')}
          selected={draft.withPhotos}
          onPress={() => set({ withPhotos: !draft.withPhotos })}
          testID="story-filter-with-photos"
          checkbox
        />
      </View>

      <Button
        title={t('story.search.apply')}
        icon="save"
        onPress={apply}
        testID="story-filter-apply"
      />
      <Button
        title={t('story.search.clearFilters')}
        variant="secondary"
        onPress={() => onApply(NO_FILTERS)}
        testID="story-filter-clear"
      />
    </Dialog>
  );
}

function Option({
  label,
  selected,
  onPress,
  testID,
  checkbox = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
  /** A toggle instead of one choice of a group. */
  checkbox?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole={checkbox ? 'checkbox' : 'radio'}
      accessibilityState={checkbox ? { checked: selected } : { selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
      testID={testID}
    >
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    bar: { gap: 8 },
    row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    inputBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 10 },
    filtersButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      minHeight: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
    filtersActive: { backgroundColor: colors.primary },
    filtersText: { fontSize: 14, fontWeight: '600', color: colors.primary },
    filtersTextActive: { color: colors.white },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.tint,
    },
    chipText: { fontSize: 13, color: colors.text },
    groupTitle: { fontSize: 14, fontWeight: '600', color: colors.muted },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    option: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.tint,
    },
    optionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    optionText: { fontSize: 14, color: colors.text },
    optionTextSelected: { color: colors.white },
  });
