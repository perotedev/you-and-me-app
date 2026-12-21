import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { parseGender } from 'shared';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { Layout } from '@/components/Layout';
import { CoupleDataProvider } from '@/data/useCoupleData';
import { FirstAccessPage } from '@/onboarding/FirstAccessPage';
import { GateScreen } from '@/onboarding/GateScreen';
import { InviteLinkPage } from '@/onboarding/InviteLinkPage';
import {
  CREATE_PATH,
  CreateCouplePage,
  JOIN_PATH,
  JoinCouplePage,
  OnboardingPage,
} from '@/onboarding/OnboardingPages';
import { AuthCallback } from '@/pages/AuthCallback';
import { CelebrationsPage } from '@/pages/CelebrationsPage';
import { useRegionSync } from '@/profile/regionSync';
import { ChapterFormPage } from '@/pages/ChapterFormPage';
import { MilestonePage, MomentPage } from '@/pages/EntryPage';
import { GalleryPage } from '@/pages/GalleryPage';
import { HomePage } from '@/pages/HomePage';
import { MilestoneFormPage } from '@/pages/MilestoneFormPage';
import { MomentFormPage } from '@/pages/MomentFormPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { QuickAddPage } from '@/pages/QuickAddPage';
import { SignInPage } from '@/pages/SignInPage';
import { StoryPage } from '@/pages/StoryPage';
import { applyPalette } from '@/theme';

const HOME = '/';
const SIGN_IN = '/sign-in';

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

/** The couple could not be loaded: try again, with the language and sign-out under it. */
function LoadError() {
  const { t } = useTranslation();
  return (
    <GateScreen title={t('web.error')}>
      <button type="button" className="btn justify-center" onClick={() => location.reload()}>
        {t('web.retry')}
      </button>
    </GateScreen>
  );
}

function AppRoutes() {
  const auth = useAuth();
  const gender = auth?.profile?.gender;

  useEffect(() => {
    applyPalette(gender);
  }, [gender]);
  // The browser's time zone and region, for the celebration e-mail and notifications.
  useRegionSync();

  if (!auth) return <Splash />;

  if (!auth.session) {
    return (
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/invite/:code" element={<InviteLinkPage keep to={SIGN_IN} />} />
        <Route path="*" element={<Navigate to={SIGN_IN} replace />} />
      </Routes>
    );
  }

  // First access: a name and a style before anything else.
  if (!auth.profile?.display_name || !parseGender(auth.profile.gender)) {
    return (
      <Routes>
        <Route path="/invite/:code" element={<InviteLinkPage keep to={HOME} />} />
        <Route path="*" element={<FirstAccessPage />} />
      </Routes>
    );
  }

  if (auth.couple === undefined) return <LoadError />;
  if (auth.couple === null) {
    return (
      <Routes>
        <Route index element={<OnboardingPage />} />
        <Route path={CREATE_PATH} element={<CreateCouplePage />} />
        <Route path={JOIN_PATH} element={<JoinCouplePage />} />
        <Route path="/invite/:code" element={<InviteLinkPage keep to={HOME} />} />
        <Route path="*" element={<Navigate to={HOME} replace />} />
      </Routes>
    );
  }

  const couple = auth.couple;
  return (
    <CoupleDataProvider key={couple.id} coupleId={couple.id}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage couple={couple} />} />
          <Route path="story" element={<StoryPage couple={couple} />} />
          <Route path="photos" element={<GalleryPage couple={couple} />} />
          <Route path="settings" element={<SettingsPage couple={couple} />} />
          <Route path="app" element={<Navigate to="/settings" replace />} />
        </Route>
        {/* Forms and entry screens show over the tabs, with a Back button. */}
        <Route path="story/chapters/new" element={<ChapterFormPage couple={couple} />} />
        <Route path="story/chapters/:id" element={<ChapterFormPage couple={couple} />} />
        <Route path="milestones/new" element={<MilestoneFormPage couple={couple} />} />
        <Route path="milestones/:id" element={<MilestonePage />} />
        <Route path="milestones/:id/edit" element={<MilestoneFormPage couple={couple} />} />
        <Route path="celebrations" element={<CelebrationsPage />} />
        <Route path="add" element={<QuickAddPage couple={couple} />} />
        <Route path="moments/new" element={<MomentFormPage couple={couple} />} />
        <Route path="moments/:id" element={<MomentPage />} />
        <Route path="moments/:id/edit" element={<MomentFormPage couple={couple} />} />
        <Route path="/invite/:code" element={<InviteLinkPage keep={false} to={HOME} />} />
        <Route path="*" element={<Navigate to={HOME} replace />} />
      </Routes>
    </CoupleDataProvider>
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
