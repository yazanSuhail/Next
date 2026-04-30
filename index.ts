import { registerRootComponent } from "expo";
import * as SplashScreen from "expo-splash-screen";
import { createElement } from "react";

SplashScreen.preventAutoHideAsync().catch(() => {});

import "./src/i18n/i18n";
import App from "./App";
import { ThemeProvider } from "./src/theme/ThemeContext";

function Root() {
  return createElement(ThemeProvider, null, createElement(App, null));
}

registerRootComponent(Root);
