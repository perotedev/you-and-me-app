import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LOCALE_NAMES, SUPPORTED_LOCALES, localToday, type AppLocale } from 'shared';

const FIELD =
  'w-full rounded-2xl border bg-white px-4 py-3 text-ink outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/30';

/** Label, control, counter and error, wired to the control for screen readers. */
function Field({
  label,
  error,
  counter,
  children,
}: {
  label: string;
  /** The error text, already translated. */
  error?: string | null;
  counter?: { length: number; max: number };
  children: (ids: { id: string; describedBy: string | undefined }) => React.ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const counterId = `${id}-counter`;
  const describedBy =
    [error ? errorId : null, counter ? counterId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-semibold text-ink">
          {label}
        </label>
        {counter ? (
          <span
            id={counterId}
            className={`text-xs tabular-nums ${counter.length > counter.max ? 'font-semibold text-accent' : 'text-muted'}`}
          >
            {`${counter.length}/${counter.max}`}
          </span>
        ) : null}
      </div>
      {children({ id, describedBy })}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-semibold text-accent">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface TextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  /** Shows a counter; longer text is allowed in the box and refused on save. */
  max?: number;
  placeholder?: string;
  autoFocus?: boolean;
  /** The input type, for the right phone keyboard; text by default. */
  type?: 'text' | 'email';
}

export function TextField({
  label,
  value,
  onChange,
  error,
  max,
  placeholder,
  autoFocus,
  type = 'text',
}: TextProps) {
  return (
    <Field label={label} error={error} counter={max ? { length: value.length, max } : undefined}>
      {({ id, describedBy }) => (
        <input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} ${error ? 'border-accent' : 'border-line'}`}
        />
      )}
    </Field>
  );
}

export function TextArea({ label, value, onChange, error, max }: TextProps) {
  return (
    <Field label={label} error={error} counter={max ? { length: value.length, max } : undefined}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          value={value}
          rows={4}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} resize-y ${error ? 'border-accent' : 'border-line'}`}
        />
      )}
    </Field>
  );
}

/** A local date as `YYYY-MM-DD`, with the system date picker; future days are not offered. */
export function DateField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
}) {
  return (
    <Field label={label} error={error}>
      {({ id, describedBy }) => (
        <input
          id={id}
          type="date"
          value={value}
          max={localToday()}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} ${error ? 'border-accent' : 'border-line'}`}
        />
      )}
    </Field>
  );
}

/** One choice among a few, as pills; native radios keep the arrow keys working. */
export function KindChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="block rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="font-semibold text-ink">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        className="h-6 w-6 shrink-0 accent-[var(--accent)]"
      />
    </label>
  );
}

/** The language of a moment; each name is written in its own language. */
export function LanguageSelect({
  value,
  onChange,
}: {
  value: AppLocale;
  onChange: (value: AppLocale) => void;
}) {
  const { t } = useTranslation();
  return (
    <Field label={t('moments.form.languageLabel')}>
      {({ id }) => (
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value as AppLocale)}
          className={`${FIELD} border-line`}
        >
          {SUPPORTED_LOCALES.map((locale) => (
            <option key={locale} value={locale} lang={locale}>
              {LOCALE_NAMES[locale]}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
