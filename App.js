/**
 * App.js
 * Root component. Renders the correct UI for each platform:
 *   - Web:    BookshelfApp.jsx  (React DOM, plain HTML/CSS)
 *   - Mobile: BookshelfScreen  (React Native components)
 *
 * The DatabaseManager underneath is identical on both — only the
 * view layer differs.
 */

import { Platform } from "react-native";

// On web, Metro resolves this to the React DOM component.
// On native, it resolves to the React Native screen.
const App = Platform.select({
  web:     () => require("./src/BookshelfApp").default,
  default: () => require("./src/BookshelfScreen").default,
})();

export default App;
