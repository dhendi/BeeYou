/**
 * BeeYou Local Calendar Date Helper
 * Calculates YYYY-MM-DD date strings using client local time instead of UTC to
 * prevent midnight shift bugs across routines, spoon budgeting, streaks, and health logs.
 */

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
