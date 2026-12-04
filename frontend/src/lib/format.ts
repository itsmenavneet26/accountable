// Money, percentages and dates, formatted the way the brand asks.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** $12,500, or $12,500.50 when the value has cents. */
export function money(value: number): string {
  const cents = Math.round(value * 100) % 100 !== 0;
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  });
}

/** $950, $12.5k, $1.2M: for cards and charts. */
export function shortMoney(value: number): string {
  const sign = value < 0 ? '-' : '';
  const v = Math.abs(value);
  const trim = (n: number) => n.toFixed(1).replace(/\.0$/, '');
  if (v >= 999_950) return `${sign}$${trim(v / 1_000_000)}M`;
  if (v >= 1_000) return `${sign}$${trim(v / 1_000)}k`;
  return `${sign}$${Math.round(v)}`;
}

export function percent(value: number): string {
  return `${Math.round(value)}%`;
}

/** Parses 2026-03-12 (or the date part of a timestamp) as a local calendar date. */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 12 Mar 2026 */
export function date(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = parseDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** 12 Mar 2026, 14:05 */
export function dateTime(iso: string): string {
  return `${date(iso)}, ${iso.slice(11, 16)}`;
}

/** Jan, Feb: from 2026-01 */
export function monthLabel(isoMonth: string): string {
  return MONTHS[Number(isoMonth.slice(5, 7)) - 1];
}

/** Today, Tomorrow, In 3 days, 1 day overdue, 2 days overdue */
export function dueIn(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return `In ${days} days`;
  const n = -days;
  return `${n} ${n === 1 ? 'day' : 'days'} overdue`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
