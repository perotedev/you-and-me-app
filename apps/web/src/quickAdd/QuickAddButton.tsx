import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { QUICK_ADD_MAX_PHOTOS } from 'shared';

import { Icon } from '@/components/icons';

import { setPendingPhotos } from './pending';

export const QUICK_ADD_PATH = '/add';

/**
 * The "+" above the tab bar on the Home and the Photos tab. It opens the file chooser at
 * once; picked photos open the quick add, and cancelling leaves the member where they are.
 */
export function QuickAddButton() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-20">
      <div className="mx-auto flex max-w-xl justify-end px-4">
        <button
          type="button"
          aria-label={t('web.quickAdd.open')}
          onClick={() => input.current?.click()}
          className="btn pointer-events-auto h-14 w-14 rounded-full p-0"
        >
          <Icon name="plus" className="h-7 w-7" />
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          tabIndex={-1}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])].slice(0, QUICK_ADD_MAX_PHOTOS);
            event.target.value = '';
            if (files.length === 0) return;
            setPendingPhotos(files);
            void navigate(QUICK_ADD_PATH);
          }}
        />
      </div>
    </div>
  );
}
