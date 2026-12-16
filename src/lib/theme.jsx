import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const ThemeContext = createContext({ theme: "dark", setTheme: () => {}, toggle: () => {} });

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("dark");
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("aha-theme");
      if (stored === "light" || stored === "dark") setThemeState(stored);
    } catch {
      /* storage unavailable */
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
    if (loaded.current) {
      try {
        window.localStorage.setItem("aha-theme", theme);
      } catch {
        /* storage unavailable */
      }
    }
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: setThemeState,
      toggle: () => setThemeState((t) => (t === "dark" ? "light" : "dark")),
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);