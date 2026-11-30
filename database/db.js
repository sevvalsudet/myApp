import * as SQLite from 'expo-sqlite';

/**
 * SQLite Local Database Connection
 */
const db = SQLite.openDatabaseSync('fragments.db');

// Default notebooks to seed on first run
const DEFAULT_NOTEBOOKS = [
  { name: 'daily things', coverColor: '#E6DCBF' },
  { name: 'little moments', coverColor: '#DCE6DC' },
  { name: 'travel notes', coverColor: '#CFDBEC' },
  { name: 'thoughts', coverColor: '#E8D2C2' },
];

/**
 * 1. Initialize Database
 * Creates the notebooks and entries tables, seeds default notebooks,
 * and migrates any legacy string notebookId values to numeric IDs.
 */
export function initDatabase() {
  try {
    // ── Notebooks table ──────────────────────────────────────────
    db.execSync(`
      CREATE TABLE IF NOT EXISTS notebooks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        coverColor TEXT NOT NULL DEFAULT '#E6DCBF',
        createdAt TEXT NOT NULL
      );
    `);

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

    // Add any missing columns to entries (migration safety)
    const tableInfo = db.getAllSync('PRAGMA table_info(entries);');
    const existingCols = tableInfo.map((c) => c.name);
    const colsToAdd = [
      'createdAt TEXT',
      'mood TEXT',
      'notebookId TEXT',
      'photoUri TEXT',
      'songOfTheDay TEXT',
      'movieOfTheDay TEXT',
      'quote TEXT',
    ];
    colsToAdd.forEach((colDef) => {
      const colName = colDef.split(' ')[0];
      if (!existingCols.includes(colName)) {
        try {
          db.execSync(`ALTER TABLE entries ADD COLUMN ${colDef};`);
        } catch (_) {}
      }
    });

    // ── Seed default notebooks if none exist ─────────────────────
    const nbCount = db.getFirstSync('SELECT COUNT(*) as cnt FROM notebooks;');
    if (!nbCount || nbCount.cnt === 0) {
      const now = new Date().toISOString();
      DEFAULT_NOTEBOOKS.forEach(({ name, coverColor }) => {
        db.runSync(
          'INSERT INTO notebooks (name, coverColor, createdAt) VALUES (?, ?, ?);',
          [name, coverColor, now]
        );
      });
    }

    // ── Migrate legacy string notebookId values to numeric IDs ───
    const allNotebooks = db.getAllSync('SELECT * FROM notebooks;');
    const legacyEntries = db.getAllSync(
      "SELECT id, notebookId FROM entries WHERE notebookId IS NOT NULL AND CAST(notebookId AS INTEGER) = 0 AND notebookId != '0';"
    );
    if (legacyEntries.length > 0 && allNotebooks.length > 0) {
      const fallbackId = String(allNotebooks[0].id);
      legacyEntries.forEach((e) => {
        // Try to match by name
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

// Auto-initialize when module is imported
initDatabase();

// ─────────────────────────────────────────────────────────────────────────────
// NOTEBOOK CRUD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get all notebooks with their entry count.
 */
export function getAllNotebooks() {
  try {
    const rows = db.getAllSync(`
      SELECT n.*, COUNT(e.id) as noteCount
      FROM notebooks n
      LEFT JOIN entries e ON CAST(e.notebookId AS INTEGER) = n.id
      GROUP BY n.id
      ORDER BY n.createdAt ASC;
    `);
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error getting notebooks:', error);
    return [];
  }
}

/**
 * Get a single notebook by ID (with noteCount).
 */
export function getNotebookById(id) {
  try {
    const row = db.getFirstSync(`
      SELECT n.*, COUNT(e.id) as noteCount
      FROM notebooks n
      LEFT JOIN entries e ON CAST(e.notebookId AS INTEGER) = n.id
      WHERE n.id = ?
      GROUP BY n.id;
    `, [id]);
    return row || null;
  } catch (error) {
    console.error(`[SQLite] Error getting notebook ${id}:`, error);
    return null;
  }
}

/**
 * Create a new notebook.
 * @returns {number} new notebook ID
 */
export function createNotebook({ name, coverColor }) {
  try {
    const result = db.runSync(
      'INSERT INTO notebooks (name, coverColor, createdAt) VALUES (?, ?, ?);',
      [name.trim(), coverColor || '#E6DCBF', new Date().toISOString()]
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('[SQLite] Error creating notebook:', error);
    throw error;
  }
}

/**
 * Update notebook name and/or coverColor.
 */
export function updateNotebook(id, { name, coverColor }) {
  try {
    db.runSync(
      'UPDATE notebooks SET name = ?, coverColor = ? WHERE id = ?;',
      [name.trim(), coverColor || '#E6DCBF', id]
    );
    return true;
  } catch (error) {
    console.error(`[SQLite] Error updating notebook ${id}:`, error);
    throw error;
  }
}

/**
 * Delete a notebook.
 * Entries belonging to it are reassigned to another notebook (or set to NULL if only one existed).
 */
export function deleteNotebook(id) {
  try {
    const fallback = db.getFirstSync(
      'SELECT id FROM notebooks WHERE id != ? ORDER BY id ASC LIMIT 1;',
      [id]
    );
    if (fallback) {
      db.runSync(
        "UPDATE entries SET notebookId = ? WHERE CAST(notebookId AS INTEGER) = ?;",
        [String(fallback.id), id]
      );
    } else {
      db.runSync(
        "UPDATE entries SET notebookId = NULL WHERE CAST(notebookId AS INTEGER) = ?;",
        [id]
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
// ENTRY CRUD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a new journal entry.
 */
export function createEntry({
  title = '',
  content = '',
  createdAt = new Date().toISOString(),
  mood = null,
  notebookId = null,
  photoUri = null,
  songOfTheDay = null,
  movieOfTheDay = null,
  quote = null,
}) {
  try {
    const safeContent = content ? content.trim() : '';
    if (!safeContent) throw new Error('Content cannot be empty.');

    // If no notebookId given, use the first notebook
    let resolvedId = notebookId ? String(notebookId) : null;
    if (!resolvedId) {
      const first = db.getFirstSync('SELECT id FROM notebooks ORDER BY id ASC LIMIT 1;');
      if (first) resolvedId = String(first.id);
    }

    const result = db.runSync(
      `INSERT INTO entries (title, content, createdAt, mood, notebookId, photoUri, songOfTheDay, movieOfTheDay, quote)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        title ? title.trim() : '',
        safeContent,
        createdAt || new Date().toISOString(),
        mood || null,
        resolvedId,
        photoUri || null,
        songOfTheDay ? songOfTheDay.trim() : null,
        movieOfTheDay ? movieOfTheDay.trim() : null,
        quote ? quote.trim() : null,
      ]
    );
    return result.lastInsertRowId;
  } catch (error) {
    console.error('[SQLite] Error creating entry:', error);
    throw error;
  }
}

/**
 * Get all entries (joined with notebook name & color).
 */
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

/**
 * Get a single entry by ID (joined with notebook info).
 */
export function getEntryById(id) {
  try {
    const row = db.getFirstSync(`
      SELECT e.*, n.name as notebookName, n.coverColor as notebookColor
      FROM entries e
      LEFT JOIN notebooks n ON CAST(e.notebookId AS INTEGER) = n.id
      WHERE e.id = ?;
    `, [id]);
    return row || null;
  } catch (error) {
    console.error(`[SQLite] Error retrieving entry ID ${id}:`, error);
    return null;
  }
}

/**
 * Get entries filtered by notebook ID.
 */
export function getEntriesByNotebook(notebookId) {
  try {
    const rows = db.getAllSync(`
      SELECT e.*, n.name as notebookName, n.coverColor as notebookColor
      FROM entries e
      LEFT JOIN notebooks n ON CAST(e.notebookId AS INTEGER) = n.id
      WHERE CAST(e.notebookId AS INTEGER) = ?
      ORDER BY e.createdAt DESC, e.id DESC;
    `, [notebookId]);
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error retrieving entries by notebook:', error);
    return [];
  }
}

/**
 * Update an existing journal entry.
 */
export function updateEntry(id, {
  title = '',
  content = '',
  mood = null,
  notebookId = null,
  photoUri = null,
  songOfTheDay = null,
  movieOfTheDay = null,
  quote = null,
}) {
  try {
    db.runSync(
      `UPDATE entries SET
        title = ?, content = ?, mood = ?, notebookId = ?,
        photoUri = ?, songOfTheDay = ?, movieOfTheDay = ?, quote = ?
       WHERE id = ?;`,
      [
        title ? title.trim() : '',
        content ? content.trim() : '',
        mood || null,
        notebookId ? String(notebookId) : null,
        photoUri || null,
        songOfTheDay ? songOfTheDay.trim() : null,
        movieOfTheDay ? movieOfTheDay.trim() : null,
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

/**
 * Delete a journal entry.
 */
export function deleteEntry(id) {
  try {
    db.runSync('DELETE FROM entries WHERE id = ?;', [id]);
    return true;
  } catch (error) {
    console.error(`[SQLite] Error deleting entry ID ${id}:`, error);
    throw error;
  }
}
