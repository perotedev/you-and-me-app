import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales, useLocales } from 'expo-localization';
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import {
  formattingLocale,
  loadLocaleChoice,
  resolveLocale,
  saveLocaleChoice,
  type AppLocale,
  type LocaleChoice,
} from 'shared';

// The plain instance, not useTranslation().i18n: that wrapper changes identity on every
// language switch, which would re-trigger the effects below.
import { i18n } from './instance';

interface LocaleContextValue {
  /** The active app language. */
  locale: AppLocale;
  /** What the user picked in Settings: a language or the device language. */
  choice: LocaleChoice;
  /** Locale for `formatDate` and `formatNumber` (e.g. en-GB on a British device). */
  formattingLocale: string;
  setLocale: (choice: LocaleChoice) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

void SplashScreen.preventAutoHideAsync();

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Re-renders when the system language changes, keeping "device language" mode current.
  const deviceLocales = useLocales();
  const [choice, setChoice] = useState<LocaleChoice | null>(null);

  useEffect(() => {
    let active = true;
    void loadLocaleChoice(AsyncStorage).then(async (saved) => {
      // Switch before the first render so the device language never flashes.
      await i18n.changeLanguage(resolveLocale(saved === 'device' ? null : saved, getLocales()));
      if (active) setChoice(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  const effectiveChoice = choice ?? 'device';
  const locale = resolveLocale(
    effectiveChoice === 'device' ? null : effectiveChoice,
    deviceLocales,
  );

  const ready = choice !== null;

  // Keeps i18next and the page language in sync. Skipped until the saved choice is known,
  // so it never fights the startup effect above.
  useEffect(() => {
    if (!ready) return;
    if (i18n.language !== locale) {
      void i18n.changeLanguage(locale);
    }
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale, ready]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  const setLocale = useCallback((next: LocaleChoice) => {
    setChoice(next);
    void saveLocaleChoice(AsyncStorage, next);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      choice: effectiveChoice,
      formattingLocale: formattingLocale(locale, deviceLocales),
      setLocale,
    }),
    [locale, effectiveChoice, deviceLocales, setLocale],
  );

  // Wait for the saved choice so the device language never flashes before it.
  if (!ready) return null;

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return context;
}
