import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { Layout } from '@/components/Layout';
import { supabase } from '@/lib/supabase';
import { AuthCallback } from '@/pages/AuthCallback';
import { GalleryPage } from '@/pages/GalleryPage';
import { HomePage } from '@/pages/HomePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SignInPage } from '@/pages/SignInPage';
import { StoryPage } from '@/pages/StoryPage';
import { applyPalette } from '@/theme';

function Splash() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
      <img
        src="/icons/icon-192.png"
        alt={t('web.loading')}
        className="h-20 w-20 animate-pulse rounded-3xl motion-reduce:animate-none"
      />
    </div>
  );
}

function Message({ title, body, retry }: { title: string; body?: string; retry?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <div className="card flex flex-col gap-4 p-6 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
        {body && <p className="text-muted">{body}</p>}
        {retry && (
          <button type="button" className="btn justify-center" onClick={() => location.reload()}>
            {t('web.retry')}
          </button>
        )}
        <button
          type="button"
          className="btn-soft justify-center"
          onClick={() => void supabase?.auth.signOut()}
        >
          {t('web.signOut')}
        </button>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { t } = useTranslation();
  const auth = useAuth();
  const gender = auth?.profile?.gender;

  useEffect(() => {
    applyPalette(gender);
  }, [gender]);

  if (!auth) return <Splash />;

  if (!auth.session) {
    return (
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="*" element={<Navigate to="/sign-in" replace />} />
      </Routes>
    );
  }

  if (auth.couple === undefined) return <Message title={t('web.error')} retry />;
  if (auth.couple === null) {
    return <Message title={t('web.notInCouple.title')} body={t('web.notInCouple.body')} />;
  }

  const couple = auth.couple;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage couple={couple} />} />
        <Route path="story" element={<StoryPage couple={couple} />} />
        <Route path="photos" element={<GalleryPage couple={couple} />} />
        <Route path="settings" element={<SettingsPage couple={couple} />} />
        <Route path="app" element={<Navigate to="/settings" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
