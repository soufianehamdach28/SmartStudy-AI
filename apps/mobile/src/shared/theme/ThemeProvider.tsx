import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import {
  darkTheme,
  lightTheme,
  type Theme,
  type ThemeMode,
  type ThemePreference,
} from './themes';
import { useThemeStore } from './theme.store';

export interface ThemeContextValue {
  theme: Theme;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => Promise<void>;
  isDark: boolean;
}

const defaultContextValue: ThemeContextValue = {
  theme: lightTheme,
  preference: 'system',
  setPreference: async (preference: ThemePreference) => {
    await useThemeStore.getState().setThemePreference(preference);
  },
  isDark: false,
};

const ThemeContext = createContext<ThemeContextValue>(defaultContextValue);

export interface ThemeProviderProps {
  children: ReactNode;
}

export function resolveThemeMode(
  preference: ThemePreference,
  systemScheme: 'light' | 'dark' | 'unspecified' | null | undefined,
): ThemeMode {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const preference = useThemeStore((state) => state.preference);
  const loadThemePreference = useThemeStore(
    (state) => state.loadThemePreference,
  );
  const setThemePreference = useThemeStore(
    (state) => state.setThemePreference,
  );

  useEffect(() => {
    loadThemePreference();
  }, [loadThemePreference]);

  const value = useMemo<ThemeContextValue>(() => {
    const mode = resolveThemeMode(preference, systemScheme);
    const activeTheme = mode === 'dark' ? darkTheme : lightTheme;
    return {
      theme: activeTheme,
      preference,
      setPreference: setThemePreference,
      isDark: activeTheme.isDark,
    };
  }, [preference, systemScheme, setThemePreference]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
