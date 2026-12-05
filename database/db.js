import * as SQLite from 'expo-sqlite';
import { computeNextRepeatDate } from '../utils/dateUtils';

/**
 * SQLite Local Database Connection
 */
const db = SQLite.openDatabaseSync('fragments.db');

// Default notebooks to seed on first run
const DEFAULT_NOTEBOOKS = [
  { name: 'daily things', coverColor: '#E6DCBF', type: 'journal', coverDesign: 'minimal' },
  { name: 'little moments', coverColor: '#DCE6DC', type: 'journal', coverDesign: 'lined' },
  { name: 'travel notes', coverColor: '#CFDBEC', type: 'journal', coverDesign: 'frame' },
  { name: 'daily planner', coverColor: '#E8D2C2', type: 'planner', coverDesign: 'grid' },
];

/**
 * 1. Initialize Database
 * Creates/migrates notebooks, entries, and events tables.
 */
export function initDatabase() {
  try {
    // ── Notebooks table ──────────────────────────────────────────
    db.execSync(`
      CREATE TABLE IF NOT EXISTS notebooks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        coverColor TEXT NOT NULL DEFAULT '#E6DCBF',
        type TEXT NOT NULL DEFAULT 'journal',
        coverDesign TEXT NOT NULL DEFAULT 'minimal',
        createdAt TEXT NOT NULL
      );
    `);

    // Add missing columns to notebooks (migration safety for existing users)
    const nbInfo = db.getAllSync('PRAGMA table_info(notebooks);');
    const existingNbCols = nbInfo.map((c) => c.name);
    if (!existingNbCols.includes('type')) {
      try { db.execSync("ALTER TABLE notebooks ADD COLUMN type TEXT NOT NULL DEFAULT 'journal';"); } catch (_) {}
    }
    if (!existingNbCols.includes('coverDesign')) {
      try { db.execSync("ALTER TABLE notebooks ADD COLUMN coverDesign TEXT NOT NULL DEFAULT 'minimal';"); } catch (_) {}
    }

    // ── Entries table ────────────────────────────────────────────
    db.execSync(`
      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        content TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        mood TEXT,
        notebookId TEXT,
        photoUri TEXT,
        songOfTheDay TEXT,
        movieOfTheDay TEXT,
        quote TEXT
      );
    `);

    const entryInfo = db.getAllSync('PRAGMA table_info(entries);');
    const existingEntryCols = entryInfo.map((c) => c.name);
    const entryColsToAdd = [
      'createdAt TEXT',
      'mood TEXT',
      'notebookId TEXT',
      'photoUri TEXT',
      'songOfTheDay TEXT',
      'songCoverUri TEXT',
      'songPreviewUrl TEXT',
      'movieOfTheDay TEXT',
      'movieCoverUri TEXT',
      'quote TEXT',
    ];
    entryColsToAdd.forEach((colDef) => {
      const colName = colDef.split(' ')[0];
      if (!existingEntryCols.includes(colName)) {
        try {
          db.execSync(`ALTER TABLE entries ADD COLUMN ${colDef};`);
        } catch (_) {}
      }
    });

    // ── Events table (Planner) ───────────────────────────────────
    db.execSync(`
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        reminder INTEGER NOT NULL DEFAULT 0,
        notificationId TEXT,
        isCompleted INTEGER NOT NULL DEFAULT 0,
        notebookId TEXT,
        repeat TEXT NOT NULL DEFAULT 'none',
        createdAt TEXT NOT NULL
      );
    `);

    const eventInfo = db.getAllSync('PRAGMA table_info(events);');
    const existingEventCols = eventInfo.map((c) => c.name);
    if (!existingEventCols.includes('notificationId')) {
      try { db.execSync('ALTER TABLE events ADD COLUMN notificationId TEXT;'); } catch (_) {}
    }
    if (!existingEventCols.includes('notebookId')) {
      try { db.execSync('ALTER TABLE events ADD COLUMN notebookId TEXT;'); } catch (_) {}
    }
    if (!existingEventCols.includes('repeat')) {
      try { db.execSync("ALTER TABLE events ADD COLUMN repeat TEXT NOT NULL DEFAULT 'none';"); } catch (_) {}
    }

    // ── Settings table (key-value store) ─────────────────────────
    db.execSync(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);

    // ── Seed default notebooks if none exist ─────────────────────
    const nbCount = db.getFirstSync('SELECT COUNT(*) as cnt FROM notebooks;');
    if (!nbCount || nbCount.cnt === 0) {
      const now = new Date().toISOString();
      DEFAULT_NOTEBOOKS.forEach(({ name, coverColor, type, coverDesign }) => {
        db.runSync(
          'INSERT INTO notebooks (name, coverColor, type, coverDesign, createdAt) VALUES (?, ?, ?, ?, ?);',
          [name, coverColor, type, coverDesign, now]
        );
      });
    }

    // ── Migrate legacy string notebookId values on entries ───────
    const allNotebooks = db.getAllSync('SELECT * FROM notebooks;');
    const legacyEntries = db.getAllSync(
      "SELECT id, notebookId FROM entries WHERE notebookId IS NOT NULL AND CAST(notebookId AS INTEGER) = 0 AND notebookId != '0';"
    );
    if (legacyEntries.length > 0 && allNotebooks.length > 0) {
      const fallbackId = String(allNotebooks[0].id);
      legacyEntries.forEach((e) => {
        const match = allNotebooks.find(
          (n) => n.name.toLowerCase() === (e.notebookId || '').toLowerCase()
        );
        const resolvedId = match ? String(match.id) : fallbackId;
        db.runSync('UPDATE entries SET notebookId = ? WHERE id = ?;', [
          resolvedId,
          e.id,
        ]);
      });
    }

    console.log('[SQLite] Database initialized successfully.');
  } catch (error) {
    console.error('[SQLite] Failed to initialize database:', error);
  }
}

initDatabase();

// ─────────────────────────────────────────────────────────────────────────────
// NOTEBOOK CRUD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get all notebooks (optionally filtered by type: 'journal' | 'planner')
 * Includes noteCount (entries for journal, events for planner).
 */
export function getAllNotebooks(typeFilter = null) {
  try {
    const whereClause = typeFilter ? 'WHERE n.type = ?' : '';
    const params = typeFilter ? [typeFilter] : [];
    const rows = db.getAllSync(
      `
      SELECT n.*,
        CASE
          WHEN n.type = 'planner' THEN (
            SELECT COUNT(*) FROM events ev WHERE CAST(ev.notebookId AS INTEGER) = n.id
          )
          ELSE (
            SELECT COUNT(*) FROM entries e WHERE CAST(e.notebookId AS INTEGER) = n.id
          )
        END as noteCount
      FROM notebooks n
      ${whereClause}
      ORDER BY n.createdAt ASC, n.id ASC;
      `,
      params
    );
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error getting notebooks:', error);
    return [];
  }
}

/**
 * Get a single notebook by ID (with item count).
 */
export function getNotebookById(id) {
  try {
    const row = db.getFirstSync(
      `
      SELECT n.*,
        CASE
          WHEN n.type = 'planner' THEN (
            SELECT COUNT(*) FROM events ev WHERE CAST(ev.notebookId AS INTEGER) = n.id
          )
          ELSE (
            SELECT COUNT(*) FROM entries e WHERE CAST(e.notebookId AS INTEGER) = n.id
          )
        END as noteCount
      FROM notebooks n
      WHERE n.id = ?;
      `,
      [id]
    );
    return row || null;
  } catch (error) {
    console.error(`[SQLite] Error getting notebook ${id}:`, error);
    return null;
  }
}

/**
 * Create a new notebook with type ('journal' | 'planner'), name, coverColor, and coverDesign.
 */
export function createNotebook({
  name,
  coverColor = '#E6DCBF',
  type = 'journal',
  coverDesign = 'minimal',
}) {
  try {
    const result = db.runSync(
      'INSERT INTO notebooks (name, coverColor, type, coverDesign, createdAt) VALUES (?, ?, ?, ?, ?);',
      [
        name.trim(),
        coverColor || '#E6DCBF',
        type === 'planner' ? 'planner' : 'journal',
        coverDesign || 'minimal',
        new Date().toISOString(),
      ]
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('[SQLite] Error creating notebook:', error);
    throw error;
  }
}

/**
 * Update notebook name, coverColor, type, and coverDesign.
 */
export function updateNotebook(
  id,
  { name, coverColor, type = 'journal', coverDesign = 'minimal' }
) {
  try {
    db.runSync(
      'UPDATE notebooks SET name = ?, coverColor = ?, type = ?, coverDesign = ? WHERE id = ?;',
      [
        name.trim(),
        coverColor || '#E6DCBF',
        type === 'planner' ? 'planner' : 'journal',
        coverDesign || 'minimal',
        id,
      ]
    );
    return true;
  } catch (error) {
    console.error(`[SQLite] Error updating notebook ${id}:`, error);
    throw error;
  }
}

/**
 * Delete a notebook safely: reassigns its entries/events to another notebook of the same type if available.
 */
export function deleteNotebook(id) {
  try {
    const target = db.getFirstSync('SELECT * FROM notebooks WHERE id = ?;', [id]);
    const targetType = target?.type || 'journal';
    const fallback = db.getFirstSync(
      'SELECT id FROM notebooks WHERE id != ? AND type = ? ORDER BY id ASC LIMIT 1;',
      [id, targetType]
    );

    if (targetType === 'planner') {
      db.runSync(
        'UPDATE events SET notebookId = ? WHERE CAST(notebookId AS INTEGER) = ?;',
        [fallback ? String(fallback.id) : null, id]
      );
    } else {
      db.runSync(
        'UPDATE entries SET notebookId = ? WHERE CAST(notebookId AS INTEGER) = ?;',
        [fallback ? String(fallback.id) : null, id]
      );
    }

    db.runSync('DELETE FROM notebooks WHERE id = ?;', [id]);
    return true;
  } catch (error) {
    console.error(`[SQLite] Error deleting notebook ${id}:`, error);
    throw error;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ENTRY CRUD (Journal)
// ─────────────────────────────────────────────────────────────────────────────

export function createEntry({
  title = '',
  content = '',
  createdAt = new Date().toISOString(),
  mood = null,
  notebookId = null,
  photoUri = null,
  songOfTheDay = null,
  songCoverUri = null,
  songPreviewUrl = null,
  movieOfTheDay = null,
  movieCoverUri = null,
  quote = null,
}) {
  try {
    const safeContent = content ? content.trim() : '';
    const hasTitle = Boolean(title && title.trim());
    const hasMedia = Boolean(
      photoUri ||
        (songOfTheDay && songOfTheDay.trim()) ||
        (movieOfTheDay && movieOfTheDay.trim()) ||
        (quote && quote.trim())
    );
    if (!safeContent && !hasTitle && !hasMedia) {
      throw new Error('Entry cannot be empty.');
    }

    let resolvedId = notebookId ? String(notebookId) : null;
    if (!resolvedId) {
      const first = db.getFirstSync(
        "SELECT id FROM notebooks WHERE type = 'journal' ORDER BY id ASC LIMIT 1;"
      );
      if (first) resolvedId = String(first.id);
    }

    const result = db.runSync(
      `INSERT INTO entries (title, content, createdAt, mood, notebookId, photoUri, songOfTheDay, songCoverUri, songPreviewUrl, movieOfTheDay, movieCoverUri, quote)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        title ? title.trim() : '',
        safeContent,
        createdAt || new Date().toISOString(),
        mood || null,
        resolvedId,
        photoUri || null,
        songOfTheDay ? songOfTheDay.trim() : null,
        songCoverUri || null,
        songPreviewUrl || null,
        movieOfTheDay ? movieOfTheDay.trim() : null,
        movieCoverUri || null,
        quote ? quote.trim() : null,
      ]
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('[SQLite] Error creating entry:', error);
    throw error;
  }
}

export function getAllEntries() {
  try {
    const rows = db.getAllSync(`
      SELECT e.*, n.name as notebookName, n.coverColor as notebookColor
      FROM entries e
      LEFT JOIN notebooks n ON CAST(e.notebookId AS INTEGER) = n.id
      ORDER BY e.createdAt DESC, e.id DESC;
    `);
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error retrieving entries:', error);
    return [];
  }
}

export function getEntryById(id) {
  try {
    const row = db.getFirstSync(
      `
      SELECT e.*, n.name as notebookName, n.coverColor as notebookColor
      FROM entries e
      LEFT JOIN notebooks n ON CAST(e.notebookId AS INTEGER) = n.id
      WHERE e.id = ?;
      `,
      [id]
    );
    return row || null;
  } catch (error) {
    console.error(`[SQLite] Error retrieving entry ID ${id}:`, error);
    return null;
  }
}

export function getEntriesByNotebook(notebookId) {
  try {
    const rows = db.getAllSync(
      `
      SELECT e.*, n.name as notebookName, n.coverColor as notebookColor
      FROM entries e
      LEFT JOIN notebooks n ON CAST(e.notebookId AS INTEGER) = n.id
      WHERE CAST(e.notebookId AS INTEGER) = ?
      ORDER BY e.createdAt DESC, e.id DESC;
      `,
      [notebookId]
    );
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error retrieving entries by notebook:', error);
    return [];
  }
}

export function updateEntry(
  id,
  {
    title = '',
    content = '',
    mood = null,
    notebookId = null,
    photoUri = null,
    songOfTheDay = null,
    songCoverUri = null,
    songPreviewUrl = null,
    movieOfTheDay = null,
    movieCoverUri = null,
    quote = null,
  }
) {
  try {
    db.runSync(
      `UPDATE entries SET
        title = ?, content = ?, mood = ?, notebookId = ?,
        photoUri = ?, songOfTheDay = ?, songCoverUri = ?, songPreviewUrl = ?, movieOfTheDay = ?, movieCoverUri = ?, quote = ?
       WHERE id = ?;`,
      [
        title ? title.trim() : '',
        content ? content.trim() : '',
        mood || null,
        notebookId ? String(notebookId) : null,
        photoUri || null,
        songOfTheDay ? songOfTheDay.trim() : null,
        songCoverUri || null,
        songPreviewUrl || null,
        movieOfTheDay ? movieOfTheDay.trim() : null,
        movieCoverUri || null,
        quote ? quote.trim() : null,
        id,
      ]
    );
    return true;
  } catch (error) {
    console.error(`[SQLite] Error updating entry ID ${id}:`, error);
    throw error;
  }
}

export function deleteEntry(id) {
  try {
    db.runSync('DELETE FROM entries WHERE id = ?;', [id]);
    return true;
  } catch (error) {
    console.error(`[SQLite] Error deleting entry ID ${id}:`, error);
    throw error;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENT CRUD (Planner)
// ─────────────────────────────────────────────────────────────────────────────

export function createEvent({
  title,
  description = '',
  date,
  time,
  reminder = 0,
  notificationId = null,
  isCompleted = 0,
  notebookId = null,
  repeat = 'none',
}) {
  try {
    const safeTitle = title ? title.trim() : '';
    if (!safeTitle) throw new Error('Event title cannot be empty.');

    let resolvedNotebookId = notebookId ? String(notebookId) : null;
    if (!resolvedNotebookId) {
      const firstPlanner = db.getFirstSync(
        "SELECT id FROM notebooks WHERE type = 'planner' ORDER BY id ASC LIMIT 1;"
      );
      if (firstPlanner) resolvedNotebookId = String(firstPlanner.id);
    }

    const result = db.runSync(
      `INSERT INTO events (title, description, date, time, reminder, notificationId, isCompleted, notebookId, repeat, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        safeTitle,
        description ? description.trim() : '',
        date,
        time,
        reminder ? 1 : 0,
        notificationId || null,
        isCompleted ? 1 : 0,
        resolvedNotebookId,
        repeat || 'none',
        new Date().toISOString(),
      ]
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('[SQLite] Error creating event:', error);
    throw error;
  }
}

export function getAllEvents() {
  try {
    const rows = db.getAllSync(`
      SELECT ev.*, n.name as notebookName, n.coverColor as notebookColor
      FROM events ev
      LEFT JOIN notebooks n ON CAST(ev.notebookId AS INTEGER) = n.id
      ORDER BY ev.date ASC, ev.time ASC, ev.id ASC;
    `);
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error getting events:', error);
    return [];
  }
}

export function getEventsByDate(dateKey) {
  try {
    const rows = db.getAllSync(
      `
      SELECT ev.*, n.name as notebookName, n.coverColor as notebookColor
      FROM events ev
      LEFT JOIN notebooks n ON CAST(ev.notebookId AS INTEGER) = n.id
      WHERE ev.date = ?
      ORDER BY ev.time ASC, ev.id ASC;
      `,
      [dateKey]
    );
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error getting events by date:', error);
    return [];
  }
}

export function getEventsByNotebook(notebookId) {
  try {
    const rows = db.getAllSync(
      `
      SELECT ev.*, n.name as notebookName, n.coverColor as notebookColor
      FROM events ev
      LEFT JOIN notebooks n ON CAST(ev.notebookId AS INTEGER) = n.id
      WHERE CAST(ev.notebookId AS INTEGER) = ?
      ORDER BY ev.date ASC, ev.time ASC, ev.id ASC;
      `,
      [notebookId]
    );
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error getting events by notebook:', error);
    return [];
  }
}

export function getUpcomingEvents(fromDateKey) {
  try {
    const rows = db.getAllSync(
      `
      SELECT ev.*, n.name as notebookName, n.coverColor as notebookColor
      FROM events ev
      LEFT JOIN notebooks n ON CAST(ev.notebookId AS INTEGER) = n.id
      WHERE ev.date >= ?
      ORDER BY ev.isCompleted ASC, ev.date ASC, ev.time ASC;
      `,
      [fromDateKey]
    );
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error getting upcoming events:', error);
    return [];
  }
}

export function updateEvent(
  id,
  {
    title,
    description = '',
    date,
    time,
    reminder = 0,
    notificationId = null,
    isCompleted = 0,
    notebookId = null,
    repeat = 'none',
  }
) {
  try {
    db.runSync(
      `UPDATE events SET
        title = ?, description = ?, date = ?, time = ?,
        reminder = ?, notificationId = ?, isCompleted = ?, notebookId = ?, repeat = ?
       WHERE id = ?;`,
      [
        title ? title.trim() : '',
        description ? description.trim() : '',
        date,
        time,
        reminder ? 1 : 0,
        notificationId || null,
        isCompleted ? 1 : 0,
        notebookId ? String(notebookId) : null,
        repeat || 'none',
        id,
      ]
    );
    return true;
  } catch (error) {
    console.error(`[SQLite] Error updating event ${id}:`, error);
    throw error;
  }
}

export function toggleEventCompleted(id) {
  try {
    const ev = db.getFirstSync('SELECT * FROM events WHERE id = ?;', [id]);
    if (!ev) return false;

    const nextCompleted = ev.isCompleted === 1 ? 0 : 1;
    db.runSync('UPDATE events SET isCompleted = ? WHERE id = ?;', [nextCompleted, id]);

    // iPhone Reminders behavior: when a repeating event is completed, schedule the next occurrence
    if (nextCompleted === 1 && ev.repeat && ev.repeat !== 'none') {
      const nextDate = computeNextRepeatDate(ev.date, ev.repeat);
      if (nextDate) {
        const existing = db.getFirstSync(
          'SELECT id FROM events WHERE title = ? AND date = ? AND time = ? AND repeat = ? LIMIT 1;',
          [ev.title, nextDate, ev.time, ev.repeat]
        );
        if (!existing) {
          db.runSync(
            `INSERT INTO events (title, description, date, time, reminder, notificationId, isCompleted, notebookId, repeat, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?);`,
            [
              ev.title,
              ev.description || '',
              nextDate,
              ev.time,
              ev.reminder ? 1 : 0,
              null,
              ev.notebookId || null,
              ev.repeat,
              new Date().toISOString(),
            ]
          );
        }
      }
    }

    return true;
  } catch (error) {
    console.error(`[SQLite] Error toggling event ${id}:`, error);
    throw error;
  }
}

export function deleteEvent(id) {
  try {
    db.runSync('DELETE FROM events WHERE id = ?;', [id]);
    return true;
  } catch (error) {
    console.error(`[SQLite] Error deleting event ${id}:`, error);
    throw error;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// APP SETTINGS CRUD
// ─────────────────────────────────────────────────────────────────────────────

export function getSetting(key, defaultValue = '') {
  try {
    const row = db.getFirstSync('SELECT value FROM settings WHERE key = ?;', [key]);
    return row && row.value !== null && row.value !== undefined
      ? row.value
      : defaultValue;
  } catch (error) {
    console.error(`[SQLite] Error reading setting ${key}:`, error);
    return defaultValue;
  }
}

export function setSetting(key, value) {
  try {
    db.runSync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);',
      [key, String(value ?? '')]
    );
    return true;
  } catch (error) {
    console.error(`[SQLite] Error saving setting ${key}:`, error);
    return false;
  }
}

export function getAppSettings() {
  const userName = getSetting('userName', '');
  const aiEnabledRaw = getSetting('aiEnabled', 'true');
  const aiLanguage = getSetting('aiLanguage', 'auto');
  return {
    userName: userName.trim(),
    aiEnabled: aiEnabledRaw !== 'false',
    aiLanguage: ['auto', 'tr', 'en'].includes(aiLanguage) ? aiLanguage : 'auto',
  };
}
