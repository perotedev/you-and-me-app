/** Shared by DateField (native) and DateField.web. */
export interface DateFieldProps {
  label: string;
  /** `YYYY-MM-DD`, or '' when no date is chosen yet. */
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  testID?: string;
}

/** `YYYY-MM-DD` to a local Date at midnight, without time-zone shifts. */
export function dateFromIso(value: string): Date {
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}
