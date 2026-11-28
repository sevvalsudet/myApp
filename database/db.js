import * as SQLite from 'expo-sqlite';

// Open or create the local SQLite database file on the device
const db = SQLite.openDatabaseSync('fragments.db');

/**
 * Initialize the database table for journal entries.
 * Called once when the app loads.
 */
export function initDatabase() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      date TEXT NOT NULL,
      imageUri TEXT
    );
  `);
}

/**
 * Fetch all journal entries from the database, ordered newest first.
 * @returns {Array} List of journal entry objects
 */
export function getAllEntries() {
  return db.getAllSync('SELECT * FROM entries ORDER BY date DESC;');
}

/**
 * Fetch a single entry by its primary key ID.
 * @param {number|string} id
 * @returns {Object|null} Entry object or null if not found
 */
export function getEntryById(id) {
  return db.getFirstSync('SELECT * FROM entries WHERE id = ?;', [id]);
}

/**
 * Insert a new journal entry into the database.
 * @param {string} title
 * @param {string} content
 * @param {string} date - ISO date string
 * @param {string|null} imageUri - Optional local path to attached photo
 * @returns {number} The ID of the inserted row
 */
export function insertEntry(title, content, date, imageUri = null) {
  const result = db.runSync(
    'INSERT INTO entries (title, content, date, imageUri) VALUES (?, ?, ?, ?);',
    [title, content, date, imageUri]
  );
  return result.lastInsertRowId;
}

/**
 * Update an existing journal entry.
 * @param {number|string} id
 * @param {string} title
 * @param {string} content
 * @param {string|null} imageUri
 */
export function updateEntry(id, title, content, imageUri = null) {
  db.runSync(
    'UPDATE entries SET title = ?, content = ?, imageUri = ? WHERE id = ?;',
    [title, content, imageUri, id]
  );
}

/**
 * Delete an entry from the database.
 * @param {number|string} id
 */
export function deleteEntry(id) {
  db.runSync('DELETE FROM entries WHERE id = ?;', [id]);
}
