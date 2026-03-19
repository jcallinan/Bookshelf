/**
 * DatabaseManager.js
 * ─────────────────────────────────────────────────────────────────────────────
 * A unified, platform-agnostic SQLite manager for a book-collecting app.
 *
 * HOW IT WORKS
 * ┌─────────────────────────────────────────┐
 * │            Your app code                │
 * │   db.addBook() / db.searchBooks() …     │
 * └───────────────────┬─────────────────────┘
 *                     │  same API everywhere
 * ┌───────────────────▼─────────────────────┐
 * │          DatabaseManager                │
 * │   detects platform once at init()       │
 * └──────────┬──────────────────┬───────────┘
 *            │                  │
 * ┌──────────▼──────┐  ┌────────▼────────┐
 * │  WebAdapter     │  │  MobileAdapter  │
 * │  sql.js (WASM)  │  │  expo-sqlite    │
 * └──────────┬──────┘  └────────┬────────┘
 *            │                  │
 *      localStorage        Native .db file
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * USAGE (React)
 *   import { db } from "./db/DatabaseManager";
 *   await db.init();
 *   await db.addBook({ title: "Dune", author: "Frank Herbert", … });
 *
 * USAGE (React Native / Expo)
 *   Same import — platform detection is automatic.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Platform detection
// ─────────────────────────────────────────────────────────────────────────────

function isNative() {
  // navigator.product === "ReactNative" in all RN environments.
  // typeof document === "undefined" catches SSR / Node environments.
  return (
    typeof navigator !== "undefined" && navigator.product === "ReactNative"
  );
}

async function createAdapter() {
  if (isNative()) {
    const { MobileAdapter } = await import("./src/db/adapters/MobileAdapter");
    return new MobileAdapter();
  } else {
    const { WebAdapter } = await import("./src/db/adapters/WebAdapter");
    return new WebAdapter();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// DatabaseManager
// ─────────────────────────────────────────────────────────────────────────────

class DatabaseManager {
  constructor() {
    this._adapter = null;
    this._ready   = false;
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  /**
   * Must be called once before any other method.
   * Safe to call multiple times — subsequent calls are no-ops.
   */
  async init() {
    if (this._ready) return;
    this._adapter = await createAdapter();
    await this._adapter.init();
    await this._createSchema();
    this._ready = true;
  }

  async close() {
    await this._adapter?.close();
    this._adapter = null;
    this._ready   = false;
  }

  async reset() {
    await this._adapter.reset();
    await this._createSchema();
  }

  // ── Schema ────────────────────────────────────────────────────────────────

  async _createSchema() {
    await this._adapter.exec(`
      CREATE TABLE IF NOT EXISTS books (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        title     TEXT    NOT NULL,
        author    TEXT    NOT NULL,
        genre     TEXT,
        year      INTEGER,
        rating    INTEGER CHECK(rating BETWEEN 1 AND 5),
        read      INTEGER DEFAULT 0,
        notes     TEXT,
        added_at  TEXT    DEFAULT (datetime('now'))
      );
    `);
  }

  // ── Internal helpers ──────────────────────────────────────────────────────

  /**
   * Thin wrapper so callers don't have to await adapter.run everywhere.
   * Returns the raw adapter result (useful for lastInsertId on mobile).
   */
  async _run(sql, params = []) {
    this._assertReady();
    return await this._adapter.run(sql, params);
  }

  async _query(sql, params = []) {
    this._assertReady();
    return await this._adapter.query(sql, params);
  }

  _assertReady() {
    if (!this._ready) throw new Error("DatabaseManager: call init() first.");
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CREATE
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Insert a new book. Returns the new row's id.
   *
   * @param {Object} book
   * @param {string} book.title    – required
   * @param {string} book.author   – required
   * @param {string} [book.genre]
   * @param {number} [book.year]
   * @param {number} [book.rating] – 1–5
   * @param {boolean}[book.read]   – default false
   * @param {string} [book.notes]
   * @returns {Promise<number>}    – new row id
   */
  async addBook({ title, author, genre = null, year = null, rating = null, read = false, notes = null }) {
    const result = await this._run(
      `INSERT INTO books (title, author, genre, year, rating, read, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, author, genre, year, rating, read ? 1 : 0, notes]
    );
    // Web: adapter.lastInsertId() reads from the DB.
    // Mobile: result carries lastInsertRowId directly.
    return isNative()
      ? this._adapter.lastInsertId(result)
      : this._adapter.lastInsertId();
  }

  // ══════════════════════════════════════════════════════════════════════════
  // READ  — multiple query strategies
  // ══════════════════════════════════════════════════════════════════════════

  /** Every book, newest first. */
  async getAllBooks() {
    return this._query("SELECT * FROM books ORDER BY added_at DESC");
  }

  /** Single book by primary key. Returns null if not found. */
  async getBookById(id) {
    const rows = await this._query("SELECT * FROM books WHERE id = ?", [id]);
    return rows[0] ?? null;
  }

  /**
   * Full-text search across title, author, and notes (case-insensitive LIKE).
   * @param {string} term
   */
  async searchBooks(term) {
    const like = `%${term}%`;
    return this._query(
      `SELECT * FROM books
       WHERE title LIKE ? OR author LIKE ? OR notes LIKE ?
       ORDER BY title`,
      [like, like, like]
    );
  }

  /**
   * Filter by genre (case-insensitive exact match).
   * @param {string} genre
   */
  async getBooksByGenre(genre) {
    return this._query(
      "SELECT * FROM books WHERE LOWER(genre) = LOWER(?) ORDER BY title",
      [genre]
    );
  }

  /**
   * Filter by read / unread status.
   * @param {boolean} read
   */
  async getBooksByReadStatus(read) {
    return this._query(
      "SELECT * FROM books WHERE read = ? ORDER BY title",
      [read ? 1 : 0]
    );
  }

  /**
   * Books with rating >= minRating, highest first.
   * @param {number} minRating – 1 to 5
   */
  async getBooksByMinRating(minRating) {
    return this._query(
      "SELECT * FROM books WHERE rating >= ? ORDER BY rating DESC, title",
      [minRating]
    );
  }

  /**
   * Books published within a year range (inclusive).
   * @param {number} from
   * @param {number} to
   */
  async getBooksByYearRange(from, to) {
    return this._query(
      "SELECT * FROM books WHERE year BETWEEN ? AND ? ORDER BY year",
      [from, to]
    );
  }

  /**
   * Aggregate stats for a dashboard.
   * @returns {{ total, read_count, avg_rating, genres }}
   */
  async getStats() {
    const rows = await this._query(`
      SELECT
        COUNT(*)                          AS total,
        SUM(CASE WHEN read=1 THEN 1 ELSE 0 END)  AS read_count,
        ROUND(AVG(rating), 1)             AS avg_rating,
        COUNT(DISTINCT genre)             AS genres
      FROM books
    `);
    return rows[0];
  }

  /** All distinct genre values in the library, sorted. */
  async getGenres() {
    const rows = await this._query(
      "SELECT DISTINCT genre FROM books WHERE genre IS NOT NULL ORDER BY genre"
    );
    return rows.map((r) => r.genre);
  }

  /**
   * Paginated fetch — useful for long lists on mobile.
   * @param {number} limit  – rows per page
   * @param {number} offset – rows to skip
   */
  async getBooksPaginated(limit = 20, offset = 0) {
    return this._query(
      "SELECT * FROM books ORDER BY added_at DESC LIMIT ? OFFSET ?",
      [limit, offset]
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // UPDATE
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Partial update — pass only the fields you want to change.
   * @param {number} id
   * @param {Partial<Book>} fields
   */
  async updateBook(id, fields) {
    const ALLOWED = ["title", "author", "genre", "year", "rating", "read", "notes"];
    const entries = Object.entries(fields).filter(([k]) => ALLOWED.includes(k));
    if (entries.length === 0) return;

    const setClauses = entries.map(([k]) => `${k} = ?`).join(", ");
    const values     = entries.map(([k, v]) => (k === "read" ? (v ? 1 : 0) : v));
    await this._run(
      `UPDATE books SET ${setClauses} WHERE id = ?`,
      [...values, id]
    );
  }

  /**
   * Flip the read/unread flag for a book.
   * Uses SQL bitwise NOT so it's a single round-trip.
   * @param {number} id
   */
  async toggleRead(id) {
    await this._run("UPDATE books SET read = NOT read WHERE id = ?", [id]);
  }

  // ══════════════════════════════════════════════════════════════════════════
  // DELETE
  // ══════════════════════════════════════════════════════════════════════════

  /** Delete a single book by id. */
  async deleteBook(id) {
    await this._run("DELETE FROM books WHERE id = ?", [id]);
  }

  /** Truncate the entire books table. */
  async deleteAllBooks() {
    await this._run("DELETE FROM books");
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Singleton export — import { db } from "./db/DatabaseManager"
// ─────────────────────────────────────────────────────────────────────────────

export const db = new DatabaseManager();
