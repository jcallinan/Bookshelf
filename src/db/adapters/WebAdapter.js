/**
 * WebAdapter.js
 * SQLite for the browser via sql.js (SQLite compiled to WebAssembly).
 * Persists the entire database as a Base64 blob in localStorage.
 *
 * Install:  no npm install needed — loaded from CDN at runtime.
 * Works in: any modern browser (Chrome, Firefox, Safari, Edge).
 */

const STORAGE_KEY = "bookshelf_db_v1";
const SQL_JS_CDN  = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/sql-wasm.min.js";
const WASM_CDN    = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/";

export class WebAdapter {
  constructor() {
    this.db  = null;
    this.SQL = null;
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  async init() {
    if (this.db) return;
    await this._loadSqlJs();

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const buf = Uint8Array.from(atob(saved), (c) => c.charCodeAt(0));
      this.db = new this.SQL.Database(buf);
    } else {
      this.db = new this.SQL.Database();
    }
  }

  async close() {
    this.db?.close();
    this.db = null;
  }

  // ── Core operations ───────────────────────────────────────────────────────

  /**
   * Run a mutating statement (INSERT / UPDATE / DELETE / CREATE).
   * Always call persist() after mutations.
   */
  run(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.run(params);
    stmt.free();
    this.persist();
  }

  /**
   * Execute a SELECT and return an array of plain objects.
   */
  query(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  }

  /**
   * Run a raw SQL string (no params). Use for schema creation.
   */
  exec(sql) {
    this.db.run(sql);
  }

  /**
   * Return the rowid of the most recent INSERT.
   */
  lastInsertId() {
    return this.db.exec("SELECT last_insert_rowid() AS id")[0].values[0][0];
  }

  /**
   * Serialize the in-memory DB and save it to localStorage.
   * Called automatically after every mutation.
   */
  persist() {
    const data = this.db.export();
    const b64  = btoa(String.fromCharCode(...data));
    localStorage.setItem(STORAGE_KEY, b64);
  }

  /**
   * Wipe the persisted data and re-initialize a blank DB.
   */
  async reset() {
    localStorage.removeItem(STORAGE_KEY);
    this.db?.close();
    this.db = new this.SQL.Database();
  }

  // ── Private ───────────────────────────────────────────────────────────────

  async _loadSqlJs() {
    if (window.initSqlJs) {
      this.SQL = await window.initSqlJs({ locateFile: (f) => WASM_CDN + f });
      return;
    }
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src     = SQL_JS_CDN;
      s.onload  = resolve;
      s.onerror = () => reject(new Error("Failed to load sql.js from CDN"));
      document.head.appendChild(s);
    });
    this.SQL = await window.initSqlJs({ locateFile: (f) => WASM_CDN + f });
  }
}
