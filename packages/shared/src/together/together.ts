export interface TogetherFor {
  years: number;
  months: number;
  days: number;
}

function parts(iso: string): [number, number, number] {
  return iso.split('-').map(Number) as [number, number, number];
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * How long since `start`, both `YYYY-MM-DD`, in calendar years, months and days. A start on
 * a day a month does not have (the 31st, 29 February) counts from that month's last day.
 * Returns null when `start` is after `today`.
 */
export function togetherFor(start: string, today: string): TogetherFor | null {
  if (start > today) return null;
  const [startYear, startMonth, startDay] = parts(start);
  const [year, month, day] = parts(today);

  let totalMonths = (year - startYear) * 12 + (month - startMonth);
  // The day this month the count reaches a new month (clamped to the month's last day).
  const anchor = Math.min(startDay, daysInMonth(year, month));
  let days: number;
  if (day >= anchor) {
    days = day - anchor;
  } else {
    totalMonths -= 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevAnchor = Math.min(startDay, daysInMonth(prevYear, prevMonth));
    days = daysInMonth(prevYear, prevMonth) - prevAnchor + day;
  }
  return { years: Math.floor(totalMonths / 12), months: totalMonths % 12, days };
}
