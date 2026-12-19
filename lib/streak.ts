// The reading streak (the flip counter hanging on the podium). A day counts when you log progress
// on a book you're currently reading. Miss a day and it starts again from nothing.
// Dates are the reader's own calendar days, 'YYYY-MM-DD'.

/** The most the counter's five slots can show. */
export const STREAK_MAX = 99999;

/** The calendar day before `day` ('YYYY-MM-DD'). */
export function dayBefore(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  const prev = new Date(y, m - 1, d - 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-${String(prev.getDate()).padStart(2, '0')}`;
}

type StreakRow = { streak_count?: number | null; streak_day?: string | null };

/** The streak as it stands today: 0 once a whole day has gone by without reading being logged. */
export function currentStreak(row: StreakRow | null | undefined, today: string) {
  const day = row?.streak_day;
  if (!day || !row?.streak_count) return 0;
  return day === today || day === dayBefore(today) ? Math.min(row.streak_count, STREAK_MAX) : 0;
}

/** What to save after reading is logged today, or null if today already counts. */
export function loggedToday(row: StreakRow | null | undefined, today: string): { streak_count: number; streak_day: string } | null {
  if (row?.streak_day === today && (row.streak_count ?? 0) > 0) return null;
  const carried = row?.streak_day === dayBefore(today) ? row.streak_count ?? 0 : 0;
  return { streak_count: Math.min(carried + 1, STREAK_MAX), streak_day: today };
}
