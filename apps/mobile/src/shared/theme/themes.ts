import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
  type Theme as NavigationTheme,
} from '@react-navigation/native';
import { darkColors, lightColors, type ThemeColors } from './colors';
import {
  radii,
  shadows,
  spacing,
  type RadiiScale,
  type ShadowScale,
  type SpacingScale,
} from './spacing';
import { typography, type TypographyScale } from './typography';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  typography: TypographyScale;
  spacing: SpacingScale;
  radii: RadiiScale;
  shadows: ShadowScale;
}

export const lightTheme: Theme = {
  mode: 'light',
  isDark: false,
  colors: lightColors,
  typography,
  spacing,
  radii,
  shadows,
};

export const darkTheme: Theme = {
  mode: 'dark',
  isDark: true,
  colors: darkColors,
  typography,
  spacing,
  radii,
  shadows,
};

export function toNavigationTheme(theme: Theme): NavigationTheme {
  const base = theme.isDark ? NavigationDarkTheme : NavigationLightTheme;
  return {
    ...base,
    dark: theme.isDark,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.border,
      notification: theme.colors.danger,
    },
  };
}
