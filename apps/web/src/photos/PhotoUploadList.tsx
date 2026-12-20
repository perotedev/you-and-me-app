import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icons';
import type { UploadItem } from '@/media/usePhotoUploads';

/** Picked photos with their state: preparing, waiting, progress, sent or failed (with retry). */
export function PhotoUploadList({
  items,
  onRemove,
  onRetry,
}: {
  items: UploadItem[];
  /** Removing is offered only before a photo is sent. */
  onRemove?: (key: string) => void;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  if (items.length === 0) return null;

  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {items.map((item, index) => {
        let status: string | null = null;
        if (item.status === 'uploading') {
          status = t('media.uploading', { percent: Math.round(item.progress * 100) });
        } else if (item.status === 'done') {
          status = t('media.uploaded');
        } else if (item.status === 'failed') {
          status = item.error ? t(item.error) : t('media.failed');
        }
        const label = t('web.media.photoNumber', { number: index + 1 });
        return (
          <li key={item.key} className="flex flex-col gap-1">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-tint">
              {item.previewUrl ? (
                <img src={item.previewUrl} alt={label} className="h-full w-full object-cover" />
              ) : (
                <div
                  className="skeleton absolute inset-0"
                  role="img"
                  aria-label={t('media.loading')}
                />
              )}
              {item.status === 'uploading' ? (
                <div
                  className="absolute bottom-0 left-0 h-1 bg-accent transition-[width]"
                  style={{ width: `${Math.round(item.progress * 100)}%` }}
                />
              ) : null}
            </div>
            {status ? (
              <p
                role={item.status === 'failed' ? 'alert' : 'status'}
                className={`text-xs ${item.status === 'failed' ? 'font-semibold text-accent' : 'text-muted'}`}
              >
                {status}
              </p>
            ) : null}
            {item.status === 'failed' && onRetry && item.prepared ? (
              <button
                type="button"
                className="w-fit text-sm font-semibold text-accent"
                onClick={onRetry}
              >
                {t('media.retry')}
              </button>
            ) : null}
            {onRemove && (item.status === 'waiting' || item.status === 'failed') ? (
              <button
                type="button"
                className="w-fit text-sm font-semibold text-accent"
                aria-label={`${t('media.remove')}: ${label}`}
                onClick={() => onRemove(item.key)}
              >
                {t('media.remove')}
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * "Add photos" on a hidden file input. Browsers cannot cap how many files are picked, so
 * the caller keeps the first ones it has room for.
 */
export function AddPhotoButton({
  onPick,
  disabled = false,
  className = 'btn-soft',
  label,
}: {
  onPick: (files: File[]) => void;
  disabled?: boolean;
  className?: string;
  label?: string;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className={`${className} w-fit gap-2`}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        <Icon name="plus" className="h-5 w-5" />
        {label ?? t('media.add')}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        tabIndex={-1}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Lets the same files be picked again later.
          event.target.value = '';
          if (files.length > 0) onPick(files);
        }}
      />
    </>
  );
}
