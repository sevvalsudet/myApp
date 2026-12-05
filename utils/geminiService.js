/**
 * Gemini API Service (Interactions API v1)
 * Generates context-aware, personalized daily journal prompts using:
 *   1. Today's planner events (if any)
 *   2. Selected song or movie (if no events)
 *   3. Time-of-day general reflection (fallback context)
 *
 * Requires EXPO_PUBLIC_GEMINI_API_KEY in .env for live AI generation.
 * Falls back gracefully to curated context-aware templates when offline or unconfigured.
 */

const GEMINI_INTERACTIONS_URL =
  'https://generativelanguage.googleapis.com/v1/interactions';
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

function getGeminiApiKey() {
  return (process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
}

export function hasGeminiApiKey() {
  return Boolean(getGeminiApiKey());
}

/**
 * Determine time-of-day bucket for gentle tone matching.
 */
function getTimeOfDay(dateObj = new Date()) {
  const hour = dateObj.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/**
 * Extract plain text from a Gemini Interactions API REST response.
 * Per Interactions API v1 schema, model output lives in `steps` where `type === 'model_output'`.
 */
export function extractInteractionText(data) {
  if (!data || typeof data !== 'object') return '';

  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  if (Array.isArray(data.steps)) {
    const texts = [];
    for (const step of data.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part?.type === 'text' && typeof part.text === 'string') {
            texts.push(part.text);
          }
        }
      }
    }
    const joined = texts.join('').trim();
    if (joined) return joined;
  }

  return '';
}

/**
 * Clean up model output (remove wrapping quotes or leading bullet markers).
 */
function sanitizePromptText(raw) {
  if (!raw) return '';
  let text = raw.trim();
  text = text.replace(/^[-•*]\s*/, '');
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'")) ||
    (text.startsWith('“') && text.endsWith('”'))
  ) {
    text = text.slice(1, -1).trim();
  }
  return text;
}

/**
 * Build the prompt context priority: events -> media (song/movie) -> general.
 */
export function buildPromptContext({
  events = [],
  song = '',
  movie = '',
  now = new Date(),
  previousPrompts = [],
}) {
  const cleanEvents = (events || []).filter((ev) => ev?.title?.trim());
  const cleanSong = (song || '').trim();
  const cleanMovie = (movie || '').trim();
  const timeOfDay = getTimeOfDay(now);

  let contextType = 'general';
  let contextLabel = 'daily reflection';
  let userInput = '';

  if (cleanEvents.length > 0) {
    contextType = 'event';
    contextLabel = "from today's plans";
    const eventLines = cleanEvents
      .slice(0, 6)
      .map((ev) => {
        const status = ev.isCompleted ? 'completed' : 'scheduled';
        const timePart = ev.time ? ` at ${ev.time}` : '';
        return `- "${ev.title.trim()}"${timePart} (${status})`;
      })
      .join('\n');

    userInput = [
      `Time of day: ${timeOfDay}.`,
      `Today's planner events:\n${eventLines}`,
      cleanSong ? `Song of the day: ${cleanSong}` : null,
      cleanMovie ? `Movie/series of the day: ${cleanMovie}` : null,
      'Generate ONE warm, personal, thoughtful journaling question about one of today\'s events (how it went, how they felt, or what they are looking forward to).',
    ]
      .filter(Boolean)
      .join('\n');
  } else if (cleanSong || cleanMovie) {
    contextType = 'media';
    contextLabel = cleanSong && cleanMovie
      ? 'inspired by your media'
      : cleanSong
      ? 'inspired by your song'
      : 'inspired by your movie';

    userInput = [
      `Time of day: ${timeOfDay}.`,
      cleanSong ? `Song of the day: ${cleanSong}` : null,
      cleanMovie ? `Movie/series of the day: ${cleanMovie}` : null,
      'Generate ONE warm, introspective journaling question inspired by this song or movie/series and how it connects to their day or mood.',
    ]
      .filter(Boolean)
      .join('\n');
  } else {
    contextType = 'general';
    contextLabel = 'daily reflection';
    userInput = [
      `Time of day: ${timeOfDay}.`,
      'The user has no scheduled events and no song/movie added yet.',
      'Generate ONE gentle, grounded, creative daily journaling question suited to this time of day.',
    ].join('\n');
  }

  if (previousPrompts.length > 0) {
    const recent = previousPrompts.slice(-6).map((p) => `- ${p}`).join('\n');
    userInput += `\n\nDo NOT repeat or closely paraphrase any of these already-shown questions:\n${recent}\nPick a fresh angle or a different event if multiple exist.`;
  }

  return { contextType, contextLabel, userInput, timeOfDay };
}

/**
 * Curated local fallback prompts (used when API key is not configured or offline).
 */
function pickFallbackPrompt({ events = [], song = '', movie = '', timeOfDay = 'afternoon', previousPrompts = [] }) {
  const cleanEvents = (events || []).filter((ev) => ev?.title?.trim());
  const cleanSong = (song || '').trim();
  const cleanMovie = (movie || '').trim();
  const prevSet = new Set(previousPrompts);

  let candidates = [];

  if (cleanEvents.length > 0) {
    for (const ev of cleanEvents) {
      const t = ev.title.trim();
      if (ev.isCompleted) {
        candidates.push(
          `How did "${t}" feel once you finished it today?`,
          `What is one small detail you want to remember from "${t}"?`,
          `Did "${t}" turn out the way you expected?`
        );
      } else {
        candidates.push(
          `What are you hoping will go smoothly with "${t}" today?`,
          `How are you feeling heading into "${t}"?`,
          `What would make "${t}" feel like a win today?`
        );
      }
    }
  } else if (cleanSong || cleanMovie) {
    if (cleanSong) {
      candidates.push(
        `What mood or memory made "${cleanSong}" fit your day?`,
        `If "${cleanSong}" were the soundtrack to one scene from today, which moment would it be?`,
        `How did listening to "${cleanSong}" shift your energy today?`
      );
    }
    if (cleanMovie) {
      candidates.push(
        `Which scene or feeling from "${cleanMovie}" is still lingering with you?`,
        `What drew you to "${cleanMovie}" today?`,
        `Did anything in "${cleanMovie}" remind you of your own life right now?`
      );
    }
  } else {
    const byTime = {
      morning: [
        'What is one small thing you want to protect your energy for today?',
        'How does your mind feel as this day is just beginning?',
        'What are you quietly looking forward to today?',
      ],
      afternoon: [
        'What has been the calmest or most interesting moment of your day so far?',
        'What is taking up the most space in your thoughts right now?',
        'What small detail around you caught your attention today?',
      ],
      evening: [
        'What moment from today would you like to keep in a jar and revisit later?',
        'What surprised you or felt lighter than expected today?',
        'If today had a one-line chapter title, what would it be and why?',
      ],
      night: [
        'What thought can you gently set down on paper before resting tonight?',
        'What was one quiet win from today, even if nobody else noticed?',
        'What are you grateful made its way into your day?',
      ],
    };
    candidates = [
      ...(byTime[timeOfDay] || byTime.afternoon),
      'What felt most honest or real about your day?',
      'Who or what crossed your mind unexpectedly today?',
    ];
  }

  const fresh = candidates.filter((c) => !prevSet.has(c));
  const pool = fresh.length > 0 ? fresh : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Generate a single context-aware journal prompt via Gemini Interactions API.
 * @returns {Promise<{ prompt: string, contextType: string, contextLabel: string, source: 'gemini'|'fallback', needsApiKey: boolean }>}
 */
function buildLanguageRule(language = 'auto') {
  if (language === 'tr') return 'Always respond in natural, warm Turkish.';
  if (language === 'en') return 'Always respond in natural, gentle English.';
  return "Match the language of the user's event titles, notes, or media if clearly Turkish; otherwise write in natural, gentle English.";
}

export async function generateJournalPrompt({
  events = [],
  song = '',
  movie = '',
  previousPrompts = [],
  now = new Date(),
  language = 'auto',
} = {}) {
  const { contextType, contextLabel, userInput, timeOfDay } = buildPromptContext({
    events,
    song,
    movie,
    now,
    previousPrompts,
  });

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      prompt: pickFallbackPrompt({ events, song, movie, timeOfDay, previousPrompts }),
      contextType,
      contextLabel,
      source: 'fallback',
      needsApiKey: true,
    };
  }

  const systemInstruction = [
    'You are a warm, minimalist journaling companion inside a personal diary app called Fragments.',
    'Return ONLY one short, open-ended journaling question (max 22 words). No preamble, no quotes, no emojis, no numbering.',
    buildLanguageRule(language),
    'Keep the tone calm, human, and reflective—never cheesy or overly formal.',
  ].join(' ');

  let lastError = null;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(GEMINI_INTERACTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model,
          system_instruction: systemInstruction,
          input: userInput,
          store: false,
          generation_config: {
            max_output_tokens: 180,
          },
        }),
      });

      if (!response.ok) {
        lastError = new Error(`Gemini API HTTP ${response.status} (${model})`);
        continue;
      }

      const data = await response.json();
      const extracted = sanitizePromptText(extractInteractionText(data));
      if (!extracted) {
        lastError = new Error(`Empty response from Gemini (${model})`);
        continue;
      }

      return {
        prompt: extracted,
        contextType,
        contextLabel,
        source: 'gemini',
        needsApiKey: false,
      };
    } catch (error) {
      lastError = error;
    }
  }

  console.warn('[Gemini] Falling back to local prompt:', lastError?.message || lastError);
  return {
    prompt: pickFallbackPrompt({ events, song, movie, timeOfDay, previousPrompts }),
    contextType,
    contextLabel,
    source: 'fallback',
    needsApiKey: false,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED GEMINI CALL + JSON PARSER HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatDateKeyLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysToDateKey(dateKey, days) {
  const [y, m, d] = (dateKey || '').split('-').map(Number);
  const base = y && m && d ? new Date(y, m - 1, d) : new Date();
  base.setDate(base.getDate() + days);
  return formatDateKeyLocal(base);
}

async function callGeminiText({ systemInstruction, input, maxOutputTokens = 320 }) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return { text: null, needsApiKey: true };

  let lastError = null;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(GEMINI_INTERACTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model,
          system_instruction: systemInstruction,
          input,
          store: false,
          generation_config: {
            max_output_tokens: maxOutputTokens,
          },
        }),
      });

      if (!response.ok) {
        lastError = new Error(`Gemini API HTTP ${response.status} (${model})`);
        continue;
      }

      const data = await response.json();
      const text = extractInteractionText(data);
      if (text) return { text, needsApiKey: false };
      lastError = new Error(`Empty response (${model})`);
    } catch (err) {
      lastError = err;
    }
  }

  console.warn('[Gemini] Request failed:', lastError?.message || lastError);
  return { text: null, needsApiKey: false };
}

function parseJsonSafe(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch (_) {
        return null;
      }
    }
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. NATURAL-LANGUAGE QUICK ADD EVENT PARSER
// ─────────────────────────────────────────────────────────────────────────────

function fallbackParseEvent(text, now = new Date()) {
  const lower = text.toLowerCase();
  const todayKey = formatDateKeyLocal(now);

  let date = todayKey;
  if (lower.includes('yarın') || lower.includes('yarin') || lower.includes('tomorrow')) {
    date = addDaysToDateKey(todayKey, 1);
  } else if (lower.includes('ertesi gün') || lower.includes('ertesi gun')) {
    date = addDaysToDateKey(todayKey, 2);
  }

  let time = '09:00';
  const timeMatch = text.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (timeMatch) {
    const hh = String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0');
    const mm = String(Math.min(59, Number(timeMatch[2]))).padStart(2, '0');
    time = `${hh}:${mm}`;
  }

  let repeat = 'none';
  if (lower.includes('hafta içi') || lower.includes('hafta ici') || lower.includes('weekday')) {
    repeat = 'weekdays';
  } else if (lower.includes('her gün') || lower.includes('her gun') || lower.includes('daily')) {
    repeat = 'daily';
  } else if (lower.includes('her hafta') || lower.includes('haftalık') || lower.includes('weekly')) {
    repeat = 'weekly';
  } else if (lower.includes('her ay') || lower.includes('aylık') || lower.includes('monthly')) {
    repeat = 'monthly';
  }

  return {
    title: text.trim().slice(0, 60),
    description: '',
    date,
    time,
    repeat,
    reminder: true,
    source: 'fallback',
  };
}

/**
 * Parse a natural-language sentence (Turkish or English) into structured Planner event fields.
 * Reminder is enabled by default unless the user explicitly says not to set one.
 */
export async function parseNaturalLanguageEvent(text, now = new Date()) {
  const cleanText = (text || '').trim();
  if (!cleanText) return null;

  const todayKey = formatDateKeyLocal(now);
  const weekdayName = now.toLocaleDateString('en-US', { weekday: 'long' });

  const systemInstruction = [
    'You extract structured calendar/planner event fields from a natural-language sentence (Turkish or English).',
    'Return ONLY valid minified JSON with these exact keys:',
    '{"title":"string","description":"string","date":"YYYY-MM-DD","time":"HH:MM","repeat":"none|daily|weekdays|weekly|monthly","reminder":true}',
    'Rules:',
    '- Keep "title" concise and clean in the same language as the input (remove date/time/repeat words from the title).',
    '- "date" must be YYYY-MM-DD relative to the provided current date.',
    '- "time" must be 24-hour HH:MM (default "09:00" if unspecified; "sabah/morning"->"09:00", "öğle/noon"->"12:00", "akşam/evening"->"19:00", "gece/night"->"21:30").',
    '- "repeat" must be one of: "none", "daily", "weekdays", "weekly", "monthly".',
    '- "reminder" must be true by default unless the user explicitly says no reminder.',
    '- No markdown fences, no commentary, JSON only.',
  ].join(' ');

  const input = `Current date: ${todayKey} (${weekdayName}).\nUser input: "${cleanText}"`;

  const { text: raw } = await callGeminiText({
    systemInstruction,
    input,
    maxOutputTokens: 220,
  });

  const parsed = parseJsonSafe(raw);
  if (parsed && typeof parsed.title === 'string' && parsed.title.trim()) {
    const validRepeats = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(parsed.date || '')
      ? parsed.date
      : todayKey;
    const safeTime = /^\d{2}:\d{2}$/.test(parsed.time || '')
      ? parsed.time
      : '09:00';

    return {
      title: parsed.title.trim().slice(0, 60),
      description: typeof parsed.description === 'string' ? parsed.description.trim().slice(0, 200) : '',
      date: safeDate,
      time: safeTime,
      repeat: validRepeats.includes(parsed.repeat) ? parsed.repeat : 'none',
      reminder: parsed.reminder === false ? false : true,
      source: 'gemini',
    };
  }

  return fallbackParseEvent(cleanText, now);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. ENERGY-AWARE DAY REBALANCER ("LOW ENERGY MODE")
// ─────────────────────────────────────────────────────────────────────────────

function fallbackRebalance({ events = [], energyLevel = 'low', todayKey }) {
  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  if (energyLevel === 'energized') {
    return {
      summary: 'Your energy is high today — great momentum to tackle your key plans first.',
      suggestions: events.slice(0, 4).map((ev) => ({
        eventId: ev.id,
        title: ev.title,
        action: 'keep',
        reason: 'Keep as scheduled and ride the momentum.',
      })),
      source: 'fallback',
    };
  }

  if (energyLevel === 'balanced') {
    return {
      summary: 'A steady pace works best today — focus on one task at a time with short pauses.',
      suggestions: events.slice(0, 4).map((ev, idx) =>
        idx === events.length - 1 && events.length > 2
          ? {
              eventId: ev.id,
              title: ev.title,
              action: 'postpone',
              newDate: tomorrowKey,
              reason: 'Moving the last item to tomorrow keeps your evening calm.',
            }
          : {
              eventId: ev.id,
              title: ev.title,
              action: 'keep',
              reason: 'Manageable at a steady pace today.',
            }
      ),
      source: 'fallback',
    };
  }

  // Low energy
  return {
    summary: 'It is completely okay to take today gently. Here is a lighter version of your day.',
    suggestions: events.slice(0, 4).map((ev, idx) =>
      idx === 0
        ? {
            eventId: ev.id,
            title: ev.title,
            action: 'lighten',
            newTitle: `${ev.title} (10 min mini)`,
            newDescription: 'Keep it super light — just 10 gentle minutes is enough today.',
            reason: 'Do a gentle 10-minute version instead of full effort.',
          }
        : {
            eventId: ev.id,
            title: ev.title,
            action: 'postpone',
            newDate: tomorrowKey,
            reason: 'Give yourself room to rest and handle this tomorrow.',
          }
    ),
    source: 'fallback',
  };
}

/**
 * Rebalance today's incomplete events based on the user's current energy level.
 */
export async function rebalanceDayByEnergy({
  events = [],
  energyLevel = 'low',
  todayKey = formatDateKeyLocal(new Date()),
  language = 'auto',
} = {}) {
  const activeEvents = (events || []).filter((e) => !e.isCompleted);
  if (activeEvents.length === 0) {
    return {
      summary:
        energyLevel === 'low'
          ? 'Your schedule is already clear today — take this time to rest without guilt.'
          : 'You have an open day ahead — enjoy the breathing room.',
      suggestions: [],
      source: 'fallback',
    };
  }

  const tomorrowKey = addDaysToDateKey(todayKey, 1);
  const eventLines = activeEvents
    .slice(0, 6)
    .map((ev) => `- id:${ev.id} | "${ev.title}" | time:${ev.time} | repeat:${ev.repeat || 'none'}`)
    .join('\n');

  const systemInstruction = [
    'You are a calm, emotionally intelligent planner assistant inside an app called Fragments.',
    'Given the user\'s energy level ("low", "balanced", or "energized") and today\'s remaining events, return ONLY valid minified JSON:',
    '{"summary":"1-2 short warm sentences","suggestions":[{"eventId":123,"title":"original title","action":"postpone|lighten|keep","reason":"short 1-sentence reason","newTitle":"only if action is lighten","newDescription":"short gentle note if lighten","newDate":"YYYY-MM-DD only if postpone"}]}',
    'Rules:',
    `- ${buildLanguageRule(language)}`,
    '- For "low" energy: suggest "postpone" (to tomorrow) for non-urgent items or "lighten" (a realistic 10-min mini version) so the user feels supported, not overwhelmed.',
    '- For "balanced": keep core tasks, optionally postpone 1 overflow item if there are 3+ tasks.',
    '- For "energized": mostly "keep" with an encouraging reason.',
    '- No markdown fences, JSON only.',
  ].join(' ');

  const input = `Today: ${todayKey}, Tomorrow: ${tomorrowKey}\nEnergy level: ${energyLevel}\nRemaining events today:\n${eventLines}`;

  const { text: raw } = await callGeminiText({
    systemInstruction,
    input,
    maxOutputTokens: 520,
  });

  const parsed = parseJsonSafe(raw);
  if (parsed && typeof parsed.summary === 'string' && Array.isArray(parsed.suggestions)) {
    const validIds = new Set(activeEvents.map((e) => Number(e.id)));
    const cleaned = parsed.suggestions
      .filter((s) => validIds.has(Number(s.eventId)))
      .map((s) => ({
        eventId: Number(s.eventId),
        title: s.title || activeEvents.find((e) => Number(e.id) === Number(s.eventId))?.title || '',
        action: ['postpone', 'lighten', 'keep'].includes(s.action) ? s.action : 'keep',
        reason: typeof s.reason === 'string' ? s.reason.trim() : '',
        newTitle: typeof s.newTitle === 'string' ? s.newTitle.trim().slice(0, 60) : undefined,
        newDescription: typeof s.newDescription === 'string' ? s.newDescription.trim().slice(0, 180) : undefined,
        newDate: /^\d{4}-\d{2}-\d{2}$/.test(s.newDate || '') ? s.newDate : tomorrowKey,
      }));

    return {
      summary: parsed.summary.trim(),
      suggestions: cleaned,
      source: 'gemini',
    };
  }

  return fallbackRebalance({ events: activeEvents, energyLevel, todayKey });
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. JOURNAL + PLANNER CARE SUGGESTION (HOME SCREEN)
// ─────────────────────────────────────────────────────────────────────────────

function fallbackCareSuggestion(now = new Date()) {
  const todayKey = formatDateKeyLocal(now);
  const nextHour = Math.min(22, Math.max(10, now.getHours() + 1));
  const time = `${String(nextHour).padStart(2, '0')}:30`;

  return {
    message:
      'You have been carrying a lot lately — how about setting aside 20 quiet minutes just for yourself?',
    suggestedEvent: {
      title: '20 min coffee & music pause',
      description: 'Step away from screens, put on a favorite song, and breathe.',
      date: todayKey,
      time,
    },
    source: 'fallback',
  };
}

/**
 * Bridge recent Journal entries and Planner schedule into one warm, actionable self-care suggestion.
 */
export async function generateCareSuggestion({
  recentEntries = [],
  todayEvents = [],
  upcomingEvents = [],
  now = new Date(),
  language = 'auto',
} = {}) {
  const todayKey = formatDateKeyLocal(now);
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const entrySnippets = (recentEntries || [])
    .slice(0, 4)
    .map((e) => {
      const bits = [
        e.title ? `Title: ${e.title}` : null,
        e.content ? `Note: ${e.content.slice(0, 140)}` : null,
        e.songOfTheDay ? `Song: ${e.songOfTheDay}` : null,
        e.movieOfTheDay ? `Movie: ${e.movieOfTheDay}` : null,
      ].filter(Boolean);
      return `- ${bits.join(' | ')}`;
    })
    .join('\n');

  const scheduleLines = [...(todayEvents || []), ...(upcomingEvents || []).slice(0, 4)]
    .slice(0, 8)
    .map((ev) => `- ${ev.date} ${ev.time}: "${ev.title}" (${ev.isCompleted ? 'done' : 'pending'})`)
    .join('\n');

  const systemInstruction = [
    'You are a gentle, observant companion inside a journal + planner app called Fragments.',
    'Look at the user\'s recent journal entries and upcoming schedule, and suggest ONE small, thoughtful self-care or breathing-room moment to add to their planner.',
    'Return ONLY valid minified JSON:',
    '{"message":"1-2 warm, human sentences explaining why this pause fits right now","suggestedEvent":{"title":"short activity title (max 40 chars)","description":"short calming detail","date":"YYYY-MM-DD","time":"HH:MM"}}',
    'Rules:',
    `- ${buildLanguageRule(language)}`,
    '- Pick a realistic free time today (after current time) or tomorrow if late at night.',
    '- No emojis, no markdown fences, JSON only.',
  ].join(' ');

  const input = [
    `Current date: ${todayKey}, time: ${currentTime}.`,
    entrySnippets ? `Recent journal fragments:\n${entrySnippets}` : 'Recent journal fragments: none yet.',
    scheduleLines ? `Planner schedule:\n${scheduleLines}` : 'Planner schedule: currently open.',
  ].join('\n\n');

  const { text: raw } = await callGeminiText({
    systemInstruction,
    input,
    maxOutputTokens: 280,
  });

  const parsed = parseJsonSafe(raw);
  if (
    parsed &&
    typeof parsed.message === 'string' &&
    parsed.suggestedEvent &&
    typeof parsed.suggestedEvent.title === 'string'
  ) {
    const ev = parsed.suggestedEvent;
    return {
      message: parsed.message.trim(),
      suggestedEvent: {
        title: ev.title.trim().slice(0, 50),
        description: typeof ev.description === 'string' ? ev.description.trim().slice(0, 160) : '',
        date: /^\d{4}-\d{2}-\d{2}$/.test(ev.date || '') ? ev.date : todayKey,
        time: /^\d{2}:\d{2}$/.test(ev.time || '') ? ev.time : '19:30',
      },
      source: 'gemini',
    };
  }

  return fallbackCareSuggestion(now);
}
