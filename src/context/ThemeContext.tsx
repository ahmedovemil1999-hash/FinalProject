import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppTheme, DARK_THEME, LIGHT_THEME } from '../constants/theme';
import { storageService } from '../services/storageService';
import { ThemeMode } from '../types/models';

interface ThemeContextValue {
  theme: AppTheme;
  themeMode: ThemeMode;
  isDark: boolean;
  isThemeReady: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');
  const [isThemeReady, setIsThemeReady] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    async function loadSavedTheme() {
      try {
        const saved = await storageService.getThemeMode();
        if (isMounted && saved) {
          setThemeModeState(saved);
        }
      } finally {
        if (isMounted) {
          setIsThemeReady(true);
        }
      }
    }

    loadSavedTheme();

    return () => {
      isMounted = false;
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await storageService.saveThemeMode(mode);
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextMode: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    await setThemeMode(nextMode);
  }, [themeMode, setThemeMode]);

  const theme = useMemo<AppTheme>(() => {
    return themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;
  }, [themeMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      themeMode,
      isDark: themeMode === 'dark',
      isThemeReady,
      setThemeMode,
      toggleTheme,
    }),
    [theme, themeMode, isThemeReady, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme mütləq ThemeProvider daxilində istifadə olunmalıdır.');
  }
  return ctx;
}