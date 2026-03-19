/**
 * MobileAdapter.js
 * SQLite for React Native via expo-sqlite.
 * The database lives as a real .db file on the device's filesystem.
 *
 * Install:  npx expo install expo-sqlite
 * Works in: iOS and Android (Expo managed & bare workflow).
 *
 * expo-sqlite v13+ (SDK 50+) exposes a fully async API that mirrors
 * the Web SQL API. This adapter wraps it to match WebAdapter's interface.
 */

import * as SQLite from "expo-sqlite";

const DB_NAME = "bookshelf.db";

export class MobileAdapter {
  constructor() {
    this.db = null;
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  async init() {
    if (this.db) return;
    // openDatabaseAsync creates the file if it doesn't exist, or opens it.
    this.db = await SQLite.openDatabaseAsync(DB_NAME);
    // Enable WAL mode for better concurrent read performance.
    await this.db.execAsync("PRAGMA journal_mode = WAL;");
  }

  async close() {
    await this.db?.closeAsync();
    this.db = null;
  }

  // ── Core operations ───────────────────────────────────────────────────────

  /**
   * Run a mutating statement (INSERT / UPDATE / DELETE / CREATE).
   * Returns the SQLiteRunResult: { lastInsertRowId, changes }.
   */
  async run(sql, params = []) {
    return await this.db.runAsync(sql, params);
  }

  /**
   * Execute a SELECT and return an array of plain objects.
   */
  async query(sql, params = []) {
    return await this.db.getAllAsync(sql, params);
  }

  /**
   * Run a raw SQL string (no params). Use for schema creation / PRAGMA.
   */
  async exec(sql) {
    await this.db.execAsync(sql);
  }

  /**
   * Return the rowid of the most recent INSERT.
   * Pass in the SQLiteRunResult from `run()` for reliability.
   */
  lastInsertId(runResult) {
    return runResult?.lastInsertRowId ?? null;
  }

  /**
   * No-op on mobile — expo-sqlite writes through to disk automatically.
   * Exists so DatabaseManager can call persist() uniformly.
   */
  persist() { /* native FS, nothing to do */ }

  /**
   * Delete and recreate the database file.
   */
  async reset() {
    await this.db?.closeAsync();
    await SQLite.deleteDatabaseAsync(DB_NAME);
    this.db = null;
    await this.init();
  }
}
