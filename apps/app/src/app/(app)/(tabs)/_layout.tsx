import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabButton } from '@/components/TabButton';
import { type Palette, useThemedStyles } from '@/theme';

/** The member's main screens, with the tab bar at the bottom. */
export default function TabsLayout() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Tabs>
      {/* The slot does not shrink by default, which pushes the bar below the screen. */}
      <TabSlot style={styles.slot} />
      <TabList
        accessibilityRole="tablist"
        aria-label={t('nav.label')}
        style={[styles.bar, { paddingBottom: insets.bottom }]}
      >
        <TabTrigger name="home" href="/" asChild>
          <TabButton
            icon="home"
            iconSelected="homeSelected"
            label={t('nav.home')}
            testID="tab-home"
          />
        </TabTrigger>
        <TabTrigger name="gallery" href="/gallery" asChild>
          <TabButton
            icon="gallery"
            iconSelected="gallerySelected"
            label={t('nav.gallery')}
            testID="tab-gallery"
          />
        </TabTrigger>
        <TabTrigger name="story" href="/story" asChild>
          <TabButton
            icon="story"
            iconSelected="storySelected"
            label={t('nav.story')}
            testID="tab-story"
          />
        </TabTrigger>
        <TabTrigger name="preferences" href="/preferences" asChild>
          <TabButton
            icon="settings"
            iconSelected="settingsSelected"
            label={t('nav.settings')}
            testID="tab-settings"
          />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    slot: { flex: 1, minHeight: 0 },
    bar: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
  });
