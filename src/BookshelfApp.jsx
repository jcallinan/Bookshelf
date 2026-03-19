/**
 * BookshelfApp.jsx
 * Full React (web) UI wired to the cross-platform DatabaseManager.
 * Drop this into any Vite / CRA / Next.js project alongside the db/ folder.
 *
 * The hook and DatabaseManager are identical for React Native —
 * only this UI file would be replaced with React Native components.
 */

import { useState, useEffect, useRef } from "react";
import { useBookshelf } from "./db/useBookshelf";

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --ink:    #1a1008;
    --paper:  #f5f0e8;
    --cream:  #ede7d6;
    --rust:   #b94c1a;
    --gold:   #c9922a;
    --sage:   #5a7a5e;
    --muted:  #8a7a68;
    --border: #c8b99a;
    --card:   #faf7f2;
    --radius: 4px;
    --shadow: 0 2px 8px rgba(30,15,5,0.10);
  }

  body { background: var(--paper); color: var(--ink); font-family: 'DM Mono', monospace; }

  .app {
    min-height: 100vh;
    max-width: 1100px;
    margin: 0 auto;
    padding: 28px 16px 60px;
  }

  /* ── Header ── */
  .header {
    border-bottom: 2px solid var(--ink);
    padding-bottom: 18px;
    margin-bottom: 28px;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
  }
  .header-title {
    font-family: 'Libre Baskerville', serif;
    font-size: 2.4rem;
    font-weight: 700;
    letter-spacing: -0.5px;
    line-height: 1;
  }
  .header-title em { color: var(--rust); font-style: italic; }
  .header-sub {
    font-size: 0.65rem;
    color: var(--muted);
    letter-spacing: 0.15em;
    text-transform: uppercase;
    margin-top: 6px;
  }

  /* ── Stats ── */
  .stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    margin-bottom: 28px;
  }
  .stat-card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 16px;
    text-align: center;
  }
  .stat-num {
    font-family: 'Libre Baskerville', serif;
    font-size: 2rem;
    font-weight: 700;
    color: var(--rust);
    line-height: 1;
  }
  .stat-label { font-size: 0.62rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; margin-top: 5px; }

  /* ── Controls ── */
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 24px;
    align-items: center;
  }
  .search-wrap { flex: 1 1 220px; position: relative; }
  .search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 0.85rem; pointer-events: none; }
  .search-wrap input {
    width: 100%; padding: 9px 12px 9px 34px;
    border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--card); font-family: 'DM Mono', monospace;
    font-size: 0.78rem; color: var(--ink); outline: none; transition: border-color 0.2s;
  }
  .search-wrap input:focus { border-color: var(--rust); }

  select {
    padding: 9px 10px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--card); font-family: 'DM Mono', monospace;
    font-size: 0.75rem; color: var(--ink); cursor: pointer; outline: none;
  }
  select:focus { border-color: var(--rust); }

  /* ── Buttons ── */
  .btn {
    padding: 9px 16px; border: 1px solid var(--border); border-radius: var(--radius);
    font-family: 'DM Mono', monospace; font-size: 0.72rem; cursor: pointer;
    transition: all 0.15s; letter-spacing: 0.05em; white-space: nowrap;
  }
  .btn-primary { background: var(--rust); color: #fff; border-color: var(--rust); }
  .btn-primary:hover { background: #a03c10; }
  .btn-ghost { background: transparent; color: var(--ink); }
  .btn-ghost:hover { background: var(--cream); }
  .btn-danger { background: transparent; color: var(--rust); border-color: var(--rust); }
  .btn-danger:hover { background: var(--rust); color: #fff; }
  .btn-sm { padding: 5px 10px; font-size: 0.67rem; }

  /* ── Book grid ── */
  .book-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 16px;
  }

  .book-card {
    background: var(--card); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 20px;
    box-shadow: var(--shadow); display: flex; flex-direction: column;
    gap: 10px; transition: box-shadow 0.2s; position: relative; overflow: hidden;
  }
  .book-card::before {
    content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px;
    background: var(--border); transition: background 0.2s;
  }
  .book-card.read::before { background: var(--sage); }
  .book-card:hover { box-shadow: 0 4px 16px rgba(30,15,5,0.14); }

  .book-title {
    font-family: 'Libre Baskerville', serif;
    font-size: 1.05rem; font-weight: 700; line-height: 1.2;
  }
  .book-author { font-size: 0.72rem; color: var(--muted); }

  .book-meta { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .badge {
    font-size: 0.62rem; padding: 2px 8px; border-radius: 99px;
    border: 1px solid var(--border); color: var(--muted);
    background: var(--cream); text-transform: uppercase; letter-spacing: 0.08em;
  }
  .badge-read   { background: #dff0e0; border-color: var(--sage); color: var(--sage); }
  .badge-unread { background: var(--cream); }

  .stars { color: var(--gold); font-size: 0.85rem; letter-spacing: -1px; }
  .stars .dim { color: var(--border); }

  .book-notes {
    font-size: 0.72rem; color: var(--muted); font-style: italic;
    border-top: 1px dashed var(--border); padding-top: 8px;
  }
  .book-actions {
    display: flex; gap: 6px; margin-top: auto;
    padding-top: 8px; border-top: 1px solid var(--border);
  }

  /* ── Modal ── */
  .modal-bg {
    position: fixed; inset: 0; background: rgba(26,16,8,0.5);
    display: flex; align-items: center; justify-content: center;
    z-index: 100; padding: 16px;
  }
  .modal {
    background: var(--paper); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 28px;
    width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto;
    box-shadow: 0 8px 40px rgba(30,15,5,0.25);
  }
  .modal-title {
    font-family: 'Libre Baskerville', serif; font-size: 1.3rem; font-weight: 700;
    margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 12px;
  }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .form-group { display: flex; flex-direction: column; gap: 5px; }
  .form-group.full { grid-column: 1 / -1; }
  .form-group label { font-size: 0.65rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }
  .form-group input,
  .form-group select,
  .form-group textarea {
    padding: 8px 10px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--card); font-family: 'DM Mono', monospace;
    font-size: 0.78rem; color: var(--ink); outline: none; transition: border-color 0.2s;
  }
  .form-group input:focus,
  .form-group select:focus,
  .form-group textarea:focus { border-color: var(--rust); }
  .form-group textarea { resize: vertical; min-height: 70px; }
  .check-row { display: flex; align-items: center; gap: 8px; }
  .check-row input[type=checkbox] { accent-color: var(--sage); width: 15px; height: 15px; cursor: pointer; }
  .modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }

  /* ── Misc ── */
  .empty-state { text-align: center; padding: 60px 20px; color: var(--muted); font-size: 0.8rem; grid-column: 1/-1; }
  .empty-big { font-family: 'Libre Baskerville', serif; font-size: 2.5rem; color: var(--border); margin-bottom: 8px; }
  .loading-screen { text-align: center; padding: 80px; font-size: 0.8rem; color: var(--muted); }
  .error-bar { background: #fde; border: 1px solid var(--rust); color: var(--rust); padding: 10px 14px; border-radius: var(--radius); margin-bottom: 16px; font-size: 0.75rem; }

  @media (max-width: 600px) {
    .stats { grid-template-columns: repeat(2, 1fr); }
    .form-grid { grid-template-columns: 1fr; }
    .header-title { font-size: 1.8rem; }
  }
`;

const GENRES = ["Sci-Fi", "Fantasy", "Literary", "Non-Fiction", "Mystery", "Historical", "Romance", "Horror", "Other"];

const SEED_BOOKS = [
  { title: "Dune",                  author: "Frank Herbert",    genre: "Sci-Fi",      year: 1965, rating: 5, read: true,  notes: "A masterpiece of world-building." },
  { title: "The Name of the Wind",  author: "Patrick Rothfuss", genre: "Fantasy",     year: 2007, rating: 4, read: true,  notes: "Beautiful prose." },
  { title: "Sapiens",               author: "Yuval Noah Harari",genre: "Non-Fiction", year: 2011, rating: 4, read: false, notes: "On the reading list." },
  { title: "Neuromancer",           author: "William Gibson",   genre: "Sci-Fi",      year: 1984, rating: 4, read: true,  notes: "Coined the term cyberspace." },
  { title: "The Road",              author: "Cormac McCarthy",  genre: "Literary",    year: 2006, rating: 5, read: true,  notes: "Devastating and beautiful." },
  { title: "Atomic Habits",         author: "James Clear",      genre: "Non-Fiction", year: 2018, rating: 3, read: false },
];

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function Stars({ rating }) {
  return (
    <span className="stars">
      {[1,2,3,4,5].map((n) => (
        <span key={n} className={n <= (rating ?? 0) ? "" : "dim"}>★</span>
      ))}
    </span>
  );
}

// ── Stats dashboard ─────────────────────────────────────────────────────────

function StatsDashboard({ stats }) {
  if (!stats) return null;
  return (
    <div className="stats">
      {[
        { num: stats.total ?? 0,       label: "Total Books"  },
        { num: stats.read_count ?? 0,  label: "Books Read"   },
        { num: stats.avg_rating ?? "—",label: "Avg Rating"   },
        { num: stats.genres ?? 0,      label: "Genres"       },
      ].map(({ num, label }) => (
        <div className="stat-card" key={label}>
          <div className="stat-num">{num}</div>
          <div className="stat-label">{label}</div>
        </div>
      ))}
    </div>
  );
}

// ── Book card ────────────────────────────────────────────────────────────────

function BookCard({ book, onEdit, onDelete, onToggleRead }) {
  return (
    <div className={`book-card${book.read ? " read" : ""}`}>
      <div>
        <div className="book-title">{book.title}</div>
        <div className="book-author">{book.author}</div>
      </div>
      <div className="book-meta">
        {book.genre && <span className="badge">{book.genre}</span>}
        {book.year  && <span className="badge">{book.year}</span>}
        <span className={`badge ${book.read ? "badge-read" : "badge-unread"}`}>
          {book.read ? "✓ Read" : "Unread"}
        </span>
      </div>
      {book.rating && <Stars rating={book.rating} />}
      {book.notes  && <div className="book-notes">"{book.notes}"</div>}
      <div className="book-actions">
        <button className="btn btn-sm btn-ghost" onClick={() => onToggleRead(book.id)}>
          {book.read ? "Mark Unread" : "Mark Read"}
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => onEdit(book)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => onDelete(book.id)}>Delete</button>
      </div>
    </div>
  );
}

// ── Add / Edit form ──────────────────────────────────────────────────────────

function BookForm({ initial = {}, onSave, onClose }) {
  const [form, setForm] = useState({
    title:  initial.title  ?? "",
    author: initial.author ?? "",
    genre:  initial.genre  ?? "",
    year:   initial.year   ?? "",
    rating: initial.rating ?? "",
    read:   !!initial.read,
    notes:  initial.notes  ?? "",
  });

  const field = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = () => {
    if (!form.title.trim() || !form.author.trim()) {
      alert("Title and author are required.");
      return;
    }
    onSave({
      ...form,
      year:   form.year   ? parseInt(form.year)   : null,
      rating: form.rating ? parseInt(form.rating) : null,
    });
    onClose();
  };

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">{initial.id ? "Edit Book" : "Add a Book"}</div>
        <div className="form-grid">
          <div className="form-group full">
            <label>Title *</label>
            <input value={form.title}  onChange={field("title")}  placeholder="Book title…" />
          </div>
          <div className="form-group full">
            <label>Author *</label>
            <input value={form.author} onChange={field("author")} placeholder="Author name…" />
          </div>
          <div className="form-group">
            <label>Genre</label>
            <select value={form.genre} onChange={field("genre")}>
              <option value="">— Select —</option>
              {GENRES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Year Published</label>
            <input type="number" value={form.year} onChange={field("year")} placeholder="e.g. 1984" min="1" max="2099" />
          </div>
          <div className="form-group">
            <label>Rating (1–5)</label>
            <select value={form.rating} onChange={field("rating")}>
              <option value="">— None —</option>
              {[1,2,3,4,5].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ justifyContent: "flex-end" }}>
            <label>Status</label>
            <div className="check-row">
              <input type="checkbox" id="read-cb" checked={form.read} onChange={field("read")} />
              <label htmlFor="read-cb" style={{ textTransform: "none", fontSize: "0.78rem", cursor: "pointer" }}>
                I've read this
              </label>
            </div>
          </div>
          <div className="form-group full">
            <label>Notes</label>
            <textarea value={form.notes} onChange={field("notes")} placeholder="Thoughts, quotes, why you love it…" />
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>Save Book</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// App shell
// ─────────────────────────────────────────────────────────────────────────────

export default function BookshelfApp() {
  const shelf = useBookshelf();
  const [showForm, setShowForm] = useState(false);
  const [editBook, setEditBook] = useState(null);
  const stylesInjected = useRef(false);

  useEffect(() => {
    if (stylesInjected.current) return;
    stylesInjected.current = true;
    const tag = document.createElement("style");
    tag.textContent = CSS;
    document.head.appendChild(tag);
  }, []);

  if (!shelf.ready) return <div className="loading-screen">Opening the library…</div>;

  const openEdit = (book) => { setEditBook(book); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditBook(null); };

  const handleSave = (data) => {
    if (editBook?.id) shelf.updateBook(editBook.id, data);
    else              shelf.addBook(data);
    setEditBook(null);
  };

  return (
    <div className="app">
      {/* Header */}
      <div className="header">
        <div>
          <div className="header-title">My <em>Bookshelf</em></div>
          <div className="header-sub">Personal library · SQLite-powered · Web &amp; Mobile</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {shelf.books.length === 0 && (
            <button className="btn btn-ghost" onClick={() => shelf.seedData(SEED_BOOKS)}>
              Load Sample Books
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add Book</button>
        </div>
      </div>

      {shelf.error && <div className="error-bar">Error: {shelf.error}</div>}

      {/* Stats */}
      <StatsDashboard stats={shelf.stats} />

      {/* Filter controls */}
      <div className="controls">
        <div className="search-wrap">
          <span className="search-icon">⌕</span>
          <input
            value={shelf.searchTerm}
            onChange={(e) => shelf.setSearchTerm(e.target.value)}
            placeholder="Search title, author, notes…"
          />
        </div>
        <select value={shelf.filterGenre} onChange={(e) => shelf.setFilterGenre(e.target.value)}>
          <option value="all">All Genres</option>
          {shelf.genres.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={shelf.filterRead} onChange={(e) => shelf.setFilterRead(e.target.value)}>
          <option value="all">All Status</option>
          <option value="read">Read</option>
          <option value="unread">Unread</option>
        </select>
        <select value={shelf.filterRating} onChange={(e) => shelf.setFilterRating(Number(e.target.value))}>
          <option value={0}>Any Rating</option>
          {[1,2,3,4,5].map((n) => <option key={n} value={n}>{"★".repeat(n)}+ min</option>)}
        </select>
      </div>

      {/* Book grid */}
      <div className="book-grid">
        {shelf.books.length === 0 ? (
          <div className="empty-state">
            <div className="empty-big">📚</div>
            <div>No books found. Add one or load sample books!</div>
          </div>
        ) : (
          shelf.books.map((b) => (
            <BookCard
              key={b.id}
              book={b}
              onEdit={openEdit}
              onDelete={shelf.deleteBook}
              onToggleRead={shelf.toggleRead}
            />
          ))
        )}
      </div>

      {/* Modal */}
      {showForm && (
        <BookForm
          initial={editBook ?? {}}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}
    </div>
  );
}
