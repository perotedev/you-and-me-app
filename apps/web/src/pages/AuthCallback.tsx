import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { authErrorKey, type AuthErrorKey } from 'shared';

import { supabase } from '@/lib/supabase';

/**
 * Where the e-mail link and Google return. The Supabase client exchanges the code on its own
 * (detectSessionInUrl); this screen waits for the session or shows why it failed.
 */
export function AuthCallback() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<AuthErrorKey | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const code = params.get('error_code') ?? hash.get('error_code');
    return code ? authErrorKey(code) : null;
  });

  useEffect(() => {
    if (error || !supabase) return;
    let active = true;
    supabase.auth.getSession().then(
      ({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError(authErrorKey(sessionError.code));
        else if (data.session) void navigate('/', { replace: true });
        else setError('auth.errors.linkExpired');
      },
      () => active && setError('auth.errors.generic'),
    );
    return () => {
      active = false;
    };
  }, [error, navigate]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      {error ? (
        <div className="card flex flex-col gap-4 p-6">
          <h1 className="font-display text-2xl font-bold text-ink">
            {t('auth.callback.invalidTitle')}
          </h1>
          <p className="text-muted">{t(error)}</p>
          <Link to="/sign-in" replace className="btn justify-center">
            {t('auth.callback.backToSignIn')}
          </Link>
        </div>
      ) : (
        <p className="text-muted" aria-busy="true">
          {t('auth.callback.signingIn')}
        </p>
      )}
    </div>
  );
}
