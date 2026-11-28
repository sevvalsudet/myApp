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
