const p2 = (n: number) => String(n).padStart(2, '0');

/** Today's date in the user's LOCAL timezone as YYYY-MM-DD (toISOString would use UTC and be a day behind in Bangladesh early morning). */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

export const currentMonth = () => localToday().slice(0, 7);

export function daysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** 0 = Sunday … 5 = Friday, 6 = Saturday */
export function weekday(date: string): number {
  return new Date(`${date}T00:00:00`).getDay();
}
