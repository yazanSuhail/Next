import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createAppStyles } from "./appStyles";
import { darkPalette, lightPalette, type ThemeMode } from "./themePalette";
import { loadThemeMode, saveThemeMode } from "../services/themePreferences";
import type { AppColors } from "./themePalette";

type ThemeContextValue = {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  colors: AppColors;
  styles: ReturnType<typeof createAppStyles>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");

  useEffect(() => {
    void loadThemeMode().then(setModeState);
  }, []);

  const colors = mode === "dark" ? darkPalette : lightPalette;
  const styles = useMemo(() => createAppStyles(colors), [colors]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    void saveThemeMode(m);
  }, []);

  const value = useMemo(
    () => ({ mode, setMode, colors, styles }),
    [mode, setMode, colors, styles],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within ThemeProvider");
  }
  return ctx;
}
