import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LOCALE_NAMES, SUPPORTED_LOCALES } from 'shared';

import { signOut } from '@/auth/signOut';
import { FadeIn } from '@/components/bits/FadeIn';
import { FloatingHearts } from '@/components/bits/FloatingHearts';
import { languageChoice, setLanguageChoice } from '@/i18n';

const DEVICE = 'device';

/** The language and sign-out, the only settings before the couple's space exists. */
function GateFooter() {
  const { t } = useTranslation();
  const [choice, setChoice] = useState(languageChoice);
  return (
    <div className="relative mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
      <label className="flex items-center gap-2 text-muted">
        <span>{t('settings.language.title')}</span>
        <select
          value={choice}
          onChange={(event) => {
            const value = event.target.value as typeof choice;
            setChoice(value);
            setLanguageChoice(value);
          }}
          className="rounded-full border border-line bg-white px-3 py-1.5 text-ink"
        >
          <option value={DEVICE}>{t('settings.language.useDevice')}</option>
          {SUPPORTED_LOCALES.map((locale) => (
            <option key={locale} value={locale} lang={locale}>
              {LOCALE_NAMES[locale]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="rounded-full px-3 py-1.5 font-semibold text-accent underline-offset-4 hover:underline"
        onClick={() => void signOut()}
      >
        {t('account.signOut')}
      </button>
    </div>
  );
}

/**
 * The screens before the couple's space (first access, onboarding, error): a centred card
 * over the full-screen hearts, with the language and sign-out under it.
 */
export function GateScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <FloatingHearts variant="screen" />
      <FadeIn>
        <main className="card relative flex flex-col gap-4 p-7">
          <h1 className="text-center font-display text-3xl font-bold text-ink">{title}</h1>
          {subtitle ? <p className="-mt-2 text-center text-muted">{subtitle}</p> : null}
          {children}
        </main>
        <GateFooter />
      </FadeIn>
    </div>
  );
}
