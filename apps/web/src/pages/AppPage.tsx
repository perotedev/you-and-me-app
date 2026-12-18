import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import type { Couple } from '@/auth/AuthProvider';
import { FadeIn } from '@/components/bits/FadeIn';
import {
  canPromptInstall,
  isIos,
  isIosSafari,
  isStandalone,
  promptInstall,
  subscribeInstall,
} from '@/lib/install';
import { supabase } from '@/lib/supabase';
import {
  currentSubscription,
  pushSupport,
  sendTest,
  turnOff,
  turnOn,
  type TestResult,
} from '@/push/push';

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

function PushCard({ couple }: { couple: Couple }) {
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
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="font-display text-2xl font-bold text-ink">{t('web.push.title')}</h2>
      <p className="text-muted">{t('web.push.intro')}</p>
      {body}
      {message && (
        <p role="status" className="rounded-2xl bg-tint px-4 py-3 text-sm text-accent">
          {message}
        </p>
      )}
    </section>
  );
}

/** Signing out also turns this device's notifications off, so they stop with the session. */
async function signOut() {
  await turnOff().catch(() => undefined);
  await supabase?.auth.signOut();
}

/** Install help, the notification test and sign-out. */
export function AppPage({ couple }: { couple: Couple }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <FadeIn>
        <InstallCard />
      </FadeIn>
      <FadeIn delay={0.06}>
        <PushCard couple={couple} />
      </FadeIn>
      <FadeIn delay={0.12}>
        <button
          type="button"
          className="btn-soft w-full justify-center"
          onClick={() => void signOut()}
        >
          {t('web.signOut')}
        </button>
      </FadeIn>
    </div>
  );
}
