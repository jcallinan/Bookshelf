# Bookshelf App

Cross-platform book-collecting app built with Expo. Uses SQLite on both web
and mobile via a shared `DatabaseManager` that auto-selects the right adapter.

| Platform | SQLite engine     | Persistence          |
|----------|-------------------|----------------------|
| Web      | sql.js (WASM)     | localStorage (Base64 blob) |
| iOS/Android | expo-sqlite    | Native .db file on device  |

---

## Project structure

```
bookshelf-app/
├── App.js                        # Root — picks web or native UI
├── index.js                      # Expo entry point
├── app.json                      # Expo config
├── babel.config.js
├── metro.config.js               # Allows .wasm bundling for sql.js
├── package.json
│
└── src/
    ├── BookshelfApp.jsx           # Web UI  (React DOM)
    ├── BookshelfScreen.jsx        # Mobile UI (React Native)
    └── db/
        ├── DatabaseManager.js     # Unified API — import { db } from here
        ├── useBookshelf.js        # React hook (works on both platforms)
        └── adapters/
            ├── WebAdapter.js      # sql.js implementation
            └── MobileAdapter.js   # expo-sqlite implementation
```

---

## Getting started

```bash
# 1. Install dependencies
npx expo install

# 2a. Run on web
npx expo start --web

# 2b. Run on iOS simulator
npx expo start --ios

# 2c. Run on Android emulator
npx expo start --android

# 2d. Open in Expo Go (scan QR code)
npx expo start
```

> **Use `npx expo install` instead of `npm install`** — Expo's installer pins
> all peer dependencies to versions compatible with your SDK.

---

## Using the DatabaseManager

```js
import { db } from "./src/db/DatabaseManager";

// Always init first (safe to call multiple times)
await db.init();

// CREATE
const id = await db.addBook({
  title:  "Dune",
  author: "Frank Herbert",
  genre:  "Sci-Fi",
  year:   1965,
  rating: 5,
  read:   true,
  notes:  "A masterpiece.",
});

// READ
const all       = await db.getAllBooks();
const book      = await db.getBookById(id);
const results   = await db.searchBooks("Herbert");
const scifi     = await db.getBooksByGenre("Sci-Fi");
const unread    = await db.getBooksByReadStatus(false);
const topRated  = await db.getBooksByMinRating(4);
const classics  = await db.getBooksByYearRange(1950, 1990);
const stats     = await db.getStats();
const genres    = await db.getGenres();
const page      = await db.getBooksPaginated(20, 0);

// UPDATE
await db.updateBook(id, { rating: 4, notes: "Re-read — still great." });
await db.toggleRead(id);

// DELETE
await db.deleteBook(id);
await db.deleteAllBooks();
```

---

## Adding a new table

1. Add a `CREATE TABLE IF NOT EXISTS` statement in `DatabaseManager._createSchema()`.
2. Add CRUD methods to `DatabaseManager` following the same async pattern.
3. The adapters don't need to change — they're table-agnostic.

---

## Platform notes

- **sql.js** is loaded from the Cloudflare CDN at runtime on web — no WASM
  bundling config is needed beyond the `metro.config.js` already included.
- **expo-sqlite** v15 (SDK 52) uses a fully async API. Do not use the legacy
  `openDatabase()` sync API — it is deprecated and will be removed.
- The `MobileAdapter.persist()` method is a no-op — expo-sqlite writes through
  to the native filesystem automatically on every `runAsync` call.
