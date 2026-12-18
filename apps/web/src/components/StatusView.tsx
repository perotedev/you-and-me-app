import { useTranslation } from 'react-i18next';

import type { CoupleDataState } from '@/data/useCoupleData';

/** The loading skeleton or the error with a retry, for screens that load the couple's data. */
export function StatusView({ state }: { state: Exclude<CoupleDataState, { status: 'ready' }> }) {
  const { t } = useTranslation();
  if (state.status === 'loading') {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label={t('web.loading')}>
        <div className="skeleton h-80 rounded-3xl" />
        <div className="skeleton h-24 rounded-3xl" />
      </div>
    );
  }
  return (
    <div className="card flex flex-col items-center gap-4 p-6 text-center">
      <p className="text-ink">{t('web.error')}</p>
      <button type="button" className="btn-soft" onClick={state.retry}>
        {t('web.retry')}
      </button>
    </div>
  );
}
