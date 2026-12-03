/**
 * Format an ISO date string into a readable date (e.g. "Nov 28, 2026")
 * @param {string|Date} date
 * @returns {string} Formatted date string
 */
export function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format an ISO date string into a readable time (e.g. "1:30 PM")
 * @param {string|Date} date
 * @returns {string} Formatted time string
 */
export function formatTime(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Convert a Date or ISO string into a local YYYY-MM-DD key.
 * Uses local year/month/day so entries created near midnight stay on the user's local calendar day.
 */
export function toLocalDateKey(dateInput) {
  if (!dateInput) return null;
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Navigate month forward/backward safely across year boundaries.
 * @param {number} year
 * @param {number} monthIndex - 0-indexed (0 = Jan, 11 = Dec)
 * @param {number} delta - e.g. -1 or +1
 * @returns {{ year: number, monthIndex: number }}
 */
export function shiftMonth(year, monthIndex, delta) {
  const shifted = new Date(year, monthIndex + delta, 1);
  return {
    year: shifted.getFullYear(),
    monthIndex: shifted.getMonth(),
  };
}

/**
 * Build Monday-first 7-column calendar cells for the given month.
 * @param {number} year
 * @param {number} monthIndex - 0-indexed (0 = Jan, 11 = Dec)
 * @param {Date} [referenceToday] - optional override for testing
 */
export function getMonthCalendarCells(year, monthIndex, referenceToday = new Date()) {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Convert JS getDay() (0=Sun..6=Sat) to Monday-first offset (0=Mon..6=Sun)
  const leadingEmpty = (firstDay.getDay() + 6) % 7;
  const todayKey = toLocalDateKey(referenceToday);

  const cells = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push({ type: 'empty', key: `empty-start-${i}` });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({
      type: 'day',
      key: dateKey,
      day,
      dateKey,
      isToday: dateKey === todayKey,
    });
  }

  // Pad trailing empty cells so the last row aligns cleanly in 7 columns
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailingEmpty = 7 - remainder;
    for (let i = 0; i < trailingEmpty; i += 1) {
      cells.push({ type: 'empty', key: `empty-end-${i}` });
    }
  }

  return cells;
}

/**
 * Group SQLite entry records by their local YYYY-MM-DD creation date.
 */
export function groupEntriesByDate(entries = []) {
  const map = {};
  for (const entry of entries) {
    const key = toLocalDateKey(entry?.createdAt);
    if (!key) continue;
    if (!map[key]) {
      map[key] = [];
    }
    map[key].push(entry);
  }
  return map;
}

/**
 * Repeat options matching iPhone Reminders style routines.
 */
export const REPEAT_OPTIONS = [
  { id: 'none', label: 'Never' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export function getRepeatLabel(repeatId) {
  const found = REPEAT_OPTIONS.find((opt) => opt.id === repeatId);
  return found ? found.label : 'Never';
}

/**
 * Parse a YYYY-MM-DD key into a local midnight Date object.
 */
function parseDateKeyLocal(dateKey) {
  if (!dateKey || typeof dateKey !== 'string') return null;
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/**
 * Format an event's YYYY-MM-DD date using human-friendly relative words
 * ("Today", "Tomorrow", "In 2 days", "Yesterday") when nearby,
 * or a clean short date ("8 Dec" / "8 Jan 2027") otherwise.
 * @param {string} dateKey - YYYY-MM-DD
 * @param {Date} [referenceDate] - defaults to now
 * @returns {string}
 */
export function formatRelativeEventDate(dateKey, referenceDate = new Date()) {
  const target = parseDateKeyLocal(dateKey);
  if (!target) return dateKey || '';

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.round((target.getTime() - refMidnight.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === 2) return 'In 2 days';
  if (diffDays === -1) return 'Yesterday';

  const sameYear = target.getFullYear() === refMidnight.getFullYear();
  return target.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/**
 * Compute the next YYYY-MM-DD date key for a repeating event.
 * @param {string} dateKey - YYYY-MM-DD
 * @param {'none'|'daily'|'weekdays'|'weekly'|'monthly'} repeat
 * @returns {string|null}
 */
export function computeNextRepeatDate(dateKey, repeat) {
  if (!repeat || repeat === 'none') return null;
  const base = parseDateKeyLocal(dateKey);
  if (!base) return null;

  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());

  if (repeat === 'daily') {
    next.setDate(next.getDate() + 1);
  } else if (repeat === 'weekdays') {
    // Advance at least 1 day, skipping Saturday (6) and Sunday (0)
    next.setDate(next.getDate() + 1);
    while (next.getDay() === 0 || next.getDay() === 6) {
      next.setDate(next.getDate() + 1);
    }
  } else if (repeat === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (repeat === 'monthly') {
    const targetYear = next.getFullYear();
    const targetMonth = next.getMonth() + 1;
    const origDay = next.getDate();
    // Clamp day to last day of target month (e.g. Jan 31 -> Feb 28/29)
    const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(origDay, lastDayOfTargetMonth);
    return toLocalDateKey(new Date(targetYear, targetMonth, clampedDay));
  } else {
    return null;
  }

  return toLocalDateKey(next);
}
