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
