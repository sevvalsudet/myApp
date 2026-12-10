import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toLocalDateKey,
  shiftMonth,
  getMonthCalendarCells,
  formatRelativeEventDate,
  computeNextRepeatDate,
  getRepeatLabel,
} from '../utils/dateUtils.js';
import {
  buildPromptContext,
  extractInteractionText,
  generateJournalPrompt,
} from '../utils/geminiService.js';

test('toLocalDateKey formats local Date as YYYY-MM-DD', () => {
  assert.equal(toLocalDateKey(new Date(2026, 11, 5, 19, 30)), '2026-12-05');
  assert.equal(toLocalDateKey(null), null);
});

test('shiftMonth handles year boundary transitions safely', () => {
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, monthIndex: 0 });
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, monthIndex: 11 });
});

test('getMonthCalendarCells builds Monday-first 7-column grid', () => {
  const cells = getMonthCalendarCells(2026, 11, new Date(2026, 11, 10));
  assert.equal(cells.length % 7, 0);
  const todayCell = cells.find((c) => c.type === 'day' && c.isToday);
  assert.equal(todayCell?.dateKey, '2026-12-10');
});

test('formatRelativeEventDate returns human-friendly relative labels', () => {
  const ref = new Date(2026, 11, 3, 14, 0);
  assert.equal(formatRelativeEventDate('2026-12-03', ref), 'Today');
  assert.equal(formatRelativeEventDate('2026-12-04', ref), 'Tomorrow');
  assert.equal(formatRelativeEventDate('2026-12-05', ref), 'In 2 days');
  assert.equal(formatRelativeEventDate('2026-12-02', ref), 'Yesterday');
  assert.equal(formatRelativeEventDate('2026-12-08', ref), '8 Dec');
  assert.equal(formatRelativeEventDate('2027-01-08', ref), '8 Jan 2027');
});

test('computeNextRepeatDate handles daily, weekdays, weekly, and month-end clamping', () => {
  assert.equal(computeNextRepeatDate('2026-12-03', 'none'), null);
  assert.equal(computeNextRepeatDate('2026-12-03', 'daily'), '2026-12-04');
  // Friday -> Monday (skips weekend)
  assert.equal(computeNextRepeatDate('2026-12-04', 'weekdays'), '2026-12-07');
  assert.equal(computeNextRepeatDate('2026-12-03', 'weekly'), '2026-12-10');
  // Jan 31 -> Feb 28
  assert.equal(computeNextRepeatDate('2026-01-31', 'monthly'), '2026-02-28');
  assert.equal(getRepeatLabel('weekdays'), 'Weekdays');
});

test('buildPromptContext prioritizes events > media > general', () => {
  const evCtx = buildPromptContext({
    events: [{ title: 'Presentation', time: '14:00', isCompleted: 1 }],
    song: 'Midnight Rain',
  });
  assert.equal(evCtx.contextType, 'event');

  const mediaCtx = buildPromptContext({ events: [], movie: 'Past Lives' });
  assert.equal(mediaCtx.contextType, 'media');
  assert.equal(mediaCtx.contextLabel, 'inspired by your movie');

  const genCtx = buildPromptContext({ events: [] });
  assert.equal(genCtx.contextType, 'general');
});

test('extractInteractionText reads Gemini Interactions API steps', () => {
  const text = extractInteractionText({
    steps: [
      { type: 'thought', summary: 'reasoning' },
      { type: 'model_output', content: [{ type: 'text', text: 'How did your day feel?' }] },
    ],
  });
  assert.equal(text, 'How did your day feel?');
});

test('generateJournalPrompt falls back cleanly offline without repeating prompts', async () => {
  const prevKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  process.env.EXPO_PUBLIC_GEMINI_API_KEY = '';
  try {
    const first = await generateJournalPrompt({
      events: [{ title: 'Dentist', isCompleted: 0 }],
    });
    const second = await generateJournalPrompt({
      events: [{ title: 'Dentist', isCompleted: 0 }],
      previousPrompts: [first.prompt],
    });
    assert.equal(first.source, 'fallback');
    assert.ok(first.prompt.includes('Dentist'));
    assert.notEqual(second.prompt, first.prompt);
  } finally {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = prevKey || '';
  }
});
