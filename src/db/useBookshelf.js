/**
 * useBookshelf.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Async-aware React hook that wraps DatabaseManager.
 * Works identically in React (web) and React Native.
 *
 * All DatabaseManager methods are now async, so this hook awaits them
 * and keeps your component state in sync.
 *
 * Usage:
 *   const shelf = useBookshelf();
 *   if (!shelf.ready) return <LoadingScreen />;
 *   shelf.addBook({ title: "Dune", author: "Frank Herbert" });
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { db } from "../../DatabaseManager";

export function useBookshelf() {
  const [ready,        setReady]        = useState(false);
  const [books,        setBooks]        = useState([]);
  const [stats,        setStats]        = useState(null);
  const [genres,       setGenres]       = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);

  // Filter / search state
  const [searchTerm,   setSearchTerm]   = useState("");
  const [filterGenre,  setFilterGenre]  = useState("all");
  const [filterRead,   setFilterRead]   = useState("all");   // "all" | "read" | "unread"
  const [filterRating, setFilterRating] = useState(0);

  // Debounce search so we don't hit SQLite on every keystroke
  const searchTimer = useRef(null);

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    db.init()
      .then(() => setReady(true))
      .catch((e) => setError(e.message));
  }, []);

  // ── Fetch / filter ────────────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    try {
      // Build the result set: search wins over browsing filters
      let results;
      if (searchTerm.trim()) {
        results = await db.searchBooks(searchTerm.trim());
      } else {
        results = await db.getAllBooks();
      }

      // Apply in-memory filters (avoids N+1 SQL calls for small datasets)
      if (filterGenre !== "all") {
        results = results.filter(
          (b) => (b.genre ?? "").toLowerCase() === filterGenre.toLowerCase()
        );
      }
      if (filterRead !== "all") {
        results = results.filter(
          (b) => (b.read === 1) === (filterRead === "read")
        );
      }
      if (filterRating > 0) {
        results = results.filter((b) => (b.rating ?? 0) >= filterRating);
      }

      const [newStats, newGenres] = await Promise.all([
        db.getStats(),
        db.getGenres(),
      ]);

      setBooks(results);
      setStats(newStats);
      setGenres(newGenres);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [ready, searchTerm, filterGenre, filterRead, filterRating]);

  useEffect(() => { refresh(); }, [refresh]);

  // Debounce search input
  const handleSearchChange = useCallback((term) => {
    setSearchTerm(term);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(refresh, 250);
  }, [refresh]);

  // ── CRUD actions ──────────────────────────────────────────────────────────

  const addBook = useCallback(async (data) => {
    const id = await db.addBook(data);
    await refresh();
    return id;
  }, [refresh]);

  const updateBook = useCallback(async (id, data) => {
    await db.updateBook(id, data);
    await refresh();
  }, [refresh]);

  const deleteBook = useCallback(async (id) => {
    await db.deleteBook(id);
    await refresh();
  }, [refresh]);

  const toggleRead = useCallback(async (id) => {
    await db.toggleRead(id);
    await refresh();
  }, [refresh]);

  const seedData = useCallback(async (seedBooks) => {
    for (const book of seedBooks) {
      await db.addBook(book);
    }
    await refresh();
  }, [refresh]);

  const resetAll = useCallback(async () => {
    await db.reset();
    await refresh();
  }, [refresh]);

  return {
    // State
    ready, books, stats, genres, loading, error,
    // Filters
    searchTerm, setSearchTerm: handleSearchChange,
    filterGenre, setFilterGenre,
    filterRead, setFilterRead,
    filterRating, setFilterRating,
    // Actions
    addBook, updateBook, deleteBook, toggleRead,
    seedData, resetAll, refresh,
  };
}
