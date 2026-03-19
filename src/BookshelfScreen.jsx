/**
 * BookshelfScreen.jsx
 * React Native UI — the mobile equivalent of BookshelfApp.jsx.
 * Uses the exact same useBookshelf hook and DatabaseManager underneath.
 *
 * Requires: expo-sqlite (already in package.json)
 * Compatible with iOS and Android.
 */

import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  Modal, ScrollView, StyleSheet, ActivityIndicator,
  SafeAreaView, KeyboardAvoidingView, Platform, Switch, Alert,
} from "react-native";
import { useState } from "react";
import { useBookshelf } from "./db/useBookshelf";

// ─────────────────────────────────────────────────────────────────────────────
// Design tokens
// ─────────────────────────────────────────────────────────────────────────────

const T = {
  ink:    "#1a1008",
  paper:  "#f5f0e8",
  cream:  "#ede7d6",
  rust:   "#b94c1a",
  gold:   "#c9922a",
  sage:   "#5a7a5e",
  muted:  "#8a7a68",
  border: "#c8b99a",
  card:   "#faf7f2",
};

// ─────────────────────────────────────────────────────────────────────────────
// Seed data
// ─────────────────────────────────────────────────────────────────────────────

const SEED_BOOKS = [
  { title: "Dune",                 author: "Frank Herbert",     genre: "Sci-Fi",      year: 1965, rating: 5, read: true,  notes: "A masterpiece of world-building." },
  { title: "The Name of the Wind", author: "Patrick Rothfuss",  genre: "Fantasy",     year: 2007, rating: 4, read: true,  notes: "Beautiful prose." },
  { title: "Sapiens",              author: "Yuval Noah Harari", genre: "Non-Fiction", year: 2011, rating: 4, read: false, notes: "On the reading list." },
  { title: "Neuromancer",          author: "William Gibson",    genre: "Sci-Fi",      year: 1984, rating: 4, read: true,  notes: "Coined the term cyberspace." },
  { title: "The Road",             author: "Cormac McCarthy",   genre: "Literary",    year: 2006, rating: 5, read: true,  notes: "Devastating and beautiful." },
  { title: "Atomic Habits",        author: "James Clear",       genre: "Non-Fiction", year: 2018, rating: 3, read: false },
];

const GENRES = ["Sci-Fi", "Fantasy", "Literary", "Non-Fiction", "Mystery", "Historical", "Romance", "Horror", "Other"];

// ─────────────────────────────────────────────────────────────────────────────
// Small helpers
// ─────────────────────────────────────────────────────────────────────────────

function Stars({ rating }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {[1,2,3,4,5].map((n) => (
        <Text key={n} style={{ color: n <= (rating ?? 0) ? T.gold : T.border, fontSize: 14 }}>★</Text>
      ))}
    </View>
  );
}

function Badge({ label, variant = "default" }) {
  const bg    = variant === "read" ? "#dff0e0" : T.cream;
  const color = variant === "read" ? T.sage    : T.muted;
  const borderColor = variant === "read" ? T.sage : T.border;
  return (
    <View style={[s.badge, { backgroundColor: bg, borderColor }]}>
      <Text style={[s.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Book card
// ─────────────────────────────────────────────────────────────────────────────

function BookCard({ book, onEdit, onDelete, onToggleRead }) {
  const confirmDelete = () =>
    Alert.alert("Delete Book", `Remove "${book.title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => onDelete(book.id) },
    ]);

  return (
    <View style={[s.card, book.read && s.cardRead]}>
      <View style={[s.cardAccent, { backgroundColor: book.read ? T.sage : T.border }]} />
      <View style={s.cardBody}>
        <Text style={s.bookTitle}>{book.title}</Text>
        <Text style={s.bookAuthor}>{book.author}</Text>
        <View style={s.metaRow}>
          {book.genre && <Badge label={book.genre} />}
          {book.year  && <Badge label={String(book.year)} />}
          <Badge label={book.read ? "✓ Read" : "Unread"} variant={book.read ? "read" : "default"} />
        </View>
        {book.rating ? <Stars rating={book.rating} /> : null}
        {book.notes  ? <Text style={s.notes}>"{book.notes}"</Text> : null}
        <View style={s.cardActions}>
          <TouchableOpacity style={s.btnSm} onPress={() => onToggleRead(book.id)}>
            <Text style={s.btnSmText}>{book.read ? "Mark Unread" : "Mark Read"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnSm} onPress={() => onEdit(book)}>
            <Text style={s.btnSmText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btnSm, s.btnSmDanger]} onPress={confirmDelete}>
            <Text style={[s.btnSmText, { color: T.rust }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Add / Edit form (modal)
// ─────────────────────────────────────────────────────────────────────────────

function BookForm({ initial = {}, onSave, onClose }) {
  const [form, setForm] = useState({
    title:  initial.title  ?? "",
    author: initial.author ?? "",
    genre:  initial.genre  ?? "",
    year:   initial.year   ? String(initial.year) : "",
    rating: initial.rating ? String(initial.rating) : "",
    read:   !!initial.read,
    notes:  initial.notes  ?? "",
  });
  const [genreOpen, setGenreOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.title.trim() || !form.author.trim()) {
      Alert.alert("Required", "Title and author cannot be empty.");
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
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: T.paper }}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.formScroll}>
            <View style={s.formHeader}>
              <Text style={s.formTitle}>{initial.id ? "Edit Book" : "Add a Book"}</Text>
              <TouchableOpacity onPress={onClose}>
                <Text style={{ color: T.muted, fontSize: 16 }}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={s.label}>Title *</Text>
            <TextInput style={s.input} value={form.title} onChangeText={set("title")} placeholder="Book title…" placeholderTextColor={T.muted} />

            <Text style={s.label}>Author *</Text>
            <TextInput style={s.input} value={form.author} onChangeText={set("author")} placeholder="Author name…" placeholderTextColor={T.muted} />

            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Genre</Text>
                <TouchableOpacity style={s.input} onPress={() => setGenreOpen(true)}>
                  <Text style={{ color: form.genre ? T.ink : T.muted }}>{form.genre || "— Select —"}</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>Year</Text>
                <TextInput style={s.input} value={form.year} onChangeText={set("year")} placeholder="e.g. 1984" keyboardType="numeric" placeholderTextColor={T.muted} />
              </View>
            </View>

            <Text style={s.label}>Rating</Text>
            <TouchableOpacity style={s.input} onPress={() => setRatingOpen(true)}>
              <Text style={{ color: form.rating ? T.ink : T.muted }}>
                {form.rating ? "★".repeat(parseInt(form.rating)) : "— None —"}
              </Text>
            </TouchableOpacity>

            <View style={s.switchRow}>
              <Text style={s.label}>I've read this</Text>
              <Switch
                value={form.read}
                onValueChange={set("read")}
                trackColor={{ true: T.sage }}
                thumbColor="#fff"
              />
            </View>

            <Text style={s.label}>Notes</Text>
            <TextInput
              style={[s.input, { height: 80, textAlignVertical: "top" }]}
              value={form.notes} onChangeText={set("notes")}
              placeholder="Thoughts, quotes, why you love it…"
              placeholderTextColor={T.muted}
              multiline
            />

            <View style={s.formActions}>
              <TouchableOpacity style={[s.btn, s.btnGhost]} onPress={onClose}>
                <Text style={s.btnGhostText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={save}>
                <Text style={s.btnPrimaryText}>Save Book</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Genre picker modal */}
        <Modal visible={genreOpen} transparent animationType="fade" onRequestClose={() => setGenreOpen(false)}>
          <TouchableOpacity style={s.pickerOverlay} onPress={() => setGenreOpen(false)}>
            <View style={s.pickerBox}>
              {["", ...GENRES].map((g) => (
                <TouchableOpacity key={g} style={s.pickerItem} onPress={() => { set("genre")(g); setGenreOpen(false); }}>
                  <Text style={{ color: T.ink }}>{g || "— None —"}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Rating picker modal */}
        <Modal visible={ratingOpen} transparent animationType="fade" onRequestClose={() => setRatingOpen(false)}>
          <TouchableOpacity style={s.pickerOverlay} onPress={() => setRatingOpen(false)}>
            <View style={s.pickerBox}>
              {["", "1","2","3","4","5"].map((r) => (
                <TouchableOpacity key={r} style={s.pickerItem} onPress={() => { set("rating")(r); setRatingOpen(false); }}>
                  <Text style={{ color: T.ink }}>{r ? "★".repeat(parseInt(r)) : "— None —"}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Stats row
// ─────────────────────────────────────────────────────────────────────────────

function StatsRow({ stats }) {
  if (!stats) return null;
  const items = [
    { num: stats.total ?? 0,        label: "Total"   },
    { num: stats.read_count ?? 0,   label: "Read"    },
    { num: stats.avg_rating ?? "—", label: "Avg ★"  },
    { num: stats.genres ?? 0,       label: "Genres"  },
  ];
  return (
    <View style={s.statsRow}>
      {items.map(({ num, label }) => (
        <View key={label} style={s.statCard}>
          <Text style={s.statNum}>{num}</Text>
          <Text style={s.statLabel}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main screen
// ─────────────────────────────────────────────────────────────────────────────

export default function BookshelfScreen() {
  const shelf = useBookshelf();
  const [showForm, setShowForm] = useState(false);
  const [editBook, setEditBook] = useState(null);

  if (!shelf.ready) {
    return (
      <SafeAreaView style={[s.center, { backgroundColor: T.paper }]}>
        <ActivityIndicator color={T.rust} />
        <Text style={{ color: T.muted, marginTop: 12, fontFamily: "System" }}>Opening the library…</Text>
      </SafeAreaView>
    );
  }

  const openEdit  = (book) => { setEditBook(book); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditBook(null); };
  const handleSave = (data) => {
    if (editBook?.id) shelf.updateBook(editBook.id, data);
    else              shelf.addBook(data);
    setEditBook(null);
  };

  return (
    <SafeAreaView style={s.screen}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>My Bookshelf</Text>
          <Text style={s.headerSub}>SQLite · Web &amp; Mobile</Text>
        </View>
        <TouchableOpacity style={s.btnPrimary} onPress={() => setShowForm(true)}>
          <Text style={s.btnPrimaryText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {shelf.error && (
        <View style={s.errorBar}>
          <Text style={{ color: T.rust, fontSize: 12 }}>Error: {shelf.error}</Text>
        </View>
      )}

      {/* Search */}
      <View style={s.searchWrap}>
        <TextInput
          style={s.searchInput}
          value={shelf.searchTerm}
          onChangeText={shelf.setSearchTerm}
          placeholder="Search title, author, notes…"
          placeholderTextColor={T.muted}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Filter pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterRow} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {["all", "read", "unread"].map((v) => (
          <TouchableOpacity
            key={v}
            style={[s.pill, shelf.filterRead === v && s.pillActive]}
            onPress={() => shelf.setFilterRead(v)}
          >
            <Text style={[s.pillText, shelf.filterRead === v && s.pillTextActive]}>
              {v === "all" ? "All" : v.charAt(0).toUpperCase() + v.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
        {shelf.genres.map((g) => (
          <TouchableOpacity
            key={g}
            style={[s.pill, shelf.filterGenre === g && s.pillActive]}
            onPress={() => shelf.setFilterGenre(shelf.filterGenre === g ? "all" : g)}
          >
            <Text style={[s.pillText, shelf.filterGenre === g && s.pillTextActive]}>{g}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Stats */}
      <StatsRow stats={shelf.stats} />

      {/* List */}
      {shelf.loading ? (
        <View style={s.center}><ActivityIndicator color={T.rust} /></View>
      ) : (
        <FlatList
          data={shelf.books}
          keyExtractor={(b) => String(b.id)}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 80 }}
          renderItem={({ item }) => (
            <BookCard
              book={item}
              onEdit={openEdit}
              onDelete={shelf.deleteBook}
              onToggleRead={shelf.toggleRead}
            />
          )}
          ListEmptyComponent={
            <View style={s.center}>
              <Text style={{ fontSize: 40, marginBottom: 8 }}>📚</Text>
              <Text style={{ color: T.muted, fontSize: 13 }}>No books yet.</Text>
              <TouchableOpacity
                style={[s.btn, s.btnGhost, { marginTop: 16 }]}
                onPress={() => shelf.seedData(SEED_BOOKS)}
              >
                <Text style={s.btnGhostText}>Load Sample Books</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Form modal */}
      {showForm && (
        <BookForm
          initial={editBook ?? {}}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: T.paper },
  center:       { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },

  header:       { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", padding: 16, paddingTop: 8, borderBottomWidth: 2, borderBottomColor: T.ink },
  headerTitle:  { fontSize: 26, fontWeight: "700", color: T.ink },
  headerSub:    { fontSize: 10, color: T.muted, letterSpacing: 1, textTransform: "uppercase", marginTop: 2 },

  errorBar:     { backgroundColor: "#fde", borderLeftWidth: 3, borderLeftColor: T.rust, padding: 10, margin: 12, borderRadius: 4 },

  searchWrap:   { margin: 12, marginBottom: 0 },
  searchInput:  { backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: T.ink },

  filterRow:    { marginVertical: 10 },
  pill:         { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: T.border, backgroundColor: T.cream },
  pillActive:   { backgroundColor: T.rust, borderColor: T.rust },
  pillText:     { fontSize: 12, color: T.muted },
  pillTextActive: { color: "#fff" },

  statsRow:     { flexDirection: "row", gap: 8, marginHorizontal: 12, marginBottom: 4 },
  statCard:     { flex: 1, backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 6, padding: 10, alignItems: "center" },
  statNum:      { fontSize: 20, fontWeight: "700", color: T.rust },
  statLabel:    { fontSize: 9, color: T.muted, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 2 },

  card:         { backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 6, flexDirection: "row", overflow: "hidden" },
  cardRead:     {},
  cardAccent:   { width: 4 },
  cardBody:     { flex: 1, padding: 14, gap: 7 },
  bookTitle:    { fontSize: 16, fontWeight: "700", color: T.ink },
  bookAuthor:   { fontSize: 12, color: T.muted },

  metaRow:      { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge:        { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, borderWidth: 1 },
  badgeText:    { fontSize: 10, textTransform: "uppercase", letterSpacing: 0.5 },

  notes:        { fontSize: 12, color: T.muted, fontStyle: "italic", borderTopWidth: 1, borderTopColor: T.border, paddingTop: 7 },

  cardActions:  { flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: T.border, paddingTop: 10, marginTop: 2 },
  btnSm:        { paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: T.border, borderRadius: 4 },
  btnSmDanger:  { borderColor: T.rust },
  btnSmText:    { fontSize: 11, color: T.ink },

  btn:          { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 4, borderWidth: 1, borderColor: T.border },
  btnPrimary:   { backgroundColor: T.rust, borderColor: T.rust },
  btnPrimaryText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  btnGhost:     { backgroundColor: "transparent" },
  btnGhostText: { color: T.ink, fontSize: 13 },

  formScroll:   { padding: 20, gap: 4 },
  formHeader:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: T.border },
  formTitle:    { fontSize: 20, fontWeight: "700", color: T.ink },
  label:        { fontSize: 10, color: T.muted, textTransform: "uppercase", letterSpacing: 0.8, marginTop: 12, marginBottom: 4 },
  input:        { backgroundColor: T.card, borderWidth: 1, borderColor: T.border, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 9, fontSize: 14, color: T.ink, justifyContent: "center" },
  switchRow:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
  formActions:  { flexDirection: "row", gap: 10, marginTop: 24, justifyContent: "flex-end" },

  pickerOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", padding: 40 },
  pickerBox:    { backgroundColor: T.paper, borderRadius: 8, overflow: "hidden" },
  pickerItem:   { padding: 14, borderBottomWidth: 1, borderBottomColor: T.border },
});
