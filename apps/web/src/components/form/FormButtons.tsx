import { useTranslation } from 'react-i18next';

import { Icon } from '../icons';

/** The server error, Save (disabled while saving), Cancel and, when editing, Delete. */
export function FormButtons({
  busy,
  error,
  saveLabel,
  cancelLabel,
  onCancel,
  deleteLabel,
  onDelete,
}: {
  busy: boolean;
  /** A refused save, already translated. */
  error?: string | null;
  saveLabel: string;
  cancelLabel: string;
  onCancel: () => void;
  deleteLabel?: string;
  onDelete?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="text-sm font-semibold text-accent">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn disabled:opacity-60" disabled={busy} aria-busy={busy}>
        {busy ? t('web.entry.saving') : saveLabel}
      </button>
      <button type="button" className="btn-soft" onClick={onCancel}>
        {cancelLabel}
      </button>
      {deleteLabel && onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-accent hover:bg-tint disabled:opacity-60"
        >
          <Icon name="trash" className="h-5 w-5" />
          {deleteLabel}
        </button>
      ) : null}
    </div>
  );
}
