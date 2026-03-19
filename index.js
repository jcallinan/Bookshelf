import { registerRootComponent } from "expo";
import App from "./App";

// registerRootComponent calls AppRegistry.registerComponent('main', () => App)
// and ensures the correct environment is set up for both Expo Go and native builds.
registerRootComponent(App);
