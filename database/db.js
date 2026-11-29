import * as SQLite from 'expo-sqlite';

/**
 * SQLite Local Database Connection
 * Uses Expo SQLite synchronous API for fast, reliable local storage.
 */
const db = SQLite.openDatabaseSync('fragments.db');

/**
 * 1. Initialize Database
 * Creates the `entries` table if it does not already exist.
 * Includes schema safety checks to ensure all required columns are present.
 */
export function initDatabase() {
  try {
    // Create base table with the required model columns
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

    // Verify and add any missing columns if table previously existed with old schema
    const tableInfo = db.getAllSync('PRAGMA table_info(entries);');
    const existingColumns = tableInfo.map((col) => col.name);

    if (!existingColumns.includes('createdAt')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN createdAt TEXT;'); } catch (_) {}
    }
    if (!existingColumns.includes('mood')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN mood TEXT;'); } catch (_) {}
    }
    if (!existingColumns.includes('notebookId')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN notebookId TEXT;'); } catch (_) {}
    }
    if (!existingColumns.includes('photoUri')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN photoUri TEXT;'); } catch (_) {}
    }
    if (!existingColumns.includes('songOfTheDay')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN songOfTheDay TEXT;'); } catch (_) {}
    }
    if (!existingColumns.includes('movieOfTheDay')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN movieOfTheDay TEXT;'); } catch (_) {}
    }
    if (!existingColumns.includes('quote')) {
      try { db.execSync('ALTER TABLE entries ADD COLUMN quote TEXT;'); } catch (_) {}
    }

    console.log('[SQLite] Database initialized successfully.');
  } catch (error) {
    console.error('[SQLite] Failed to initialize database:', error);
  }
}

// Automatically initialize tables when module is imported
initDatabase();

/**
 * 2. Create Journal Entry (INSERT)
 * Saves a new personal journal fragment into SQLite.
 *
 * @param {Object} entryData
 * @param {string} [entryData.title] - Optional title
 * @param {string} entryData.content - Main memory/journal text (required)
 * @param {string} [entryData.createdAt] - ISO timestamp string
 * @param {string} [entryData.mood] - Selected mood key (e.g. 'calm', 'happy')
 * @param {string} [entryData.notebookId] - Target notebook category
 * @param {string} [entryData.photoUri] - Path/identifier of attached image
 * @param {string} [entryData.songOfTheDay] - Optional song highlight
 * @param {string} [entryData.movieOfTheDay] - Optional movie highlight
 * @param {string} [entryData.quote] - Optional quote highlight
 * @returns {number} The ID of the newly inserted entry
 */
export function createEntry({
  title = '',
  content = '',
  createdAt = new Date().toISOString(),
  mood = null,
  notebookId = 'daily things',
  photoUri = null,
  songOfTheDay = null,
  movieOfTheDay = null,
  quote = null,
}) {
  try {
    const safeContent = content ? content.trim() : '';
    if (!safeContent) {
      throw new Error('Content cannot be empty.');
    }

    const result = db.runSync(
      `INSERT INTO entries (
        title, content, createdAt, mood, notebookId, photoUri, songOfTheDay, movieOfTheDay, quote
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        title ? title.trim() : '',
        safeContent,
        createdAt || new Date().toISOString(),
        mood || null,
        notebookId || 'daily things',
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
 * 3. Retrieve All Journal Entries (SELECT ALL)
 * Fetches all saved memories ordered by creation date (newest first).
 *
 * @returns {Array<Object>} List of journal entry records
 */
export function getAllEntries() {
  try {
    const rows = db.getAllSync(
      'SELECT * FROM entries ORDER BY createdAt DESC, id DESC;'
    );
    return rows || [];
  } catch (error) {
    console.error('[SQLite] Error retrieving entries:', error);
    return [];
  }
}

/**
 * 4. Retrieve Single Entry By ID (SELECT ONE)
 * Fetches a specific entry record by its primary key.
 *
 * @param {number|string} id - The entry ID
 * @returns {Object|null} Entry object or null if not found
 */
export function getEntryById(id) {
  try {
    const row = db.getFirstSync(
      'SELECT * FROM entries WHERE id = ?;',
      [id]
    );
    return row || null;
  } catch (error) {
    console.error(`[SQLite] Error retrieving entry ID ${id}:`, error);
    return null;
  }
}

/**
 * 5. Update Journal Entry (UPDATE)
 * Modifies an existing journal entry in SQLite.
 *
 * @param {number|string} id - The entry ID to update
 * @param {Object} updatedFields - Fields to update
 * @returns {boolean} True if successfully updated
 */
export function updateEntry(id, {
  title = '',
  content = '',
  mood = null,
  notebookId = 'daily things',
  photoUri = null,
  songOfTheDay = null,
  movieOfTheDay = null,
  quote = null,
}) {
  try {
    db.runSync(
      `UPDATE entries SET
        title = ?,
        content = ?,
        mood = ?,
        notebookId = ?,
        photoUri = ?,
        songOfTheDay = ?,
        movieOfTheDay = ?,
        quote = ?
      WHERE id = ?;`,
      [
        title ? title.trim() : '',
        content ? content.trim() : '',
        mood || null,
        notebookId || 'daily things',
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
 * 6. Delete Journal Entry (DELETE)
 * Permanently removes a journal record from SQLite.
 *
 * @param {number|string} id - The entry ID to delete
 * @returns {boolean} True if successfully deleted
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
