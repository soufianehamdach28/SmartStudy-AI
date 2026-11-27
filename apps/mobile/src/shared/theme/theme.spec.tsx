import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import {
  darkColors,
  darkTheme,
  lightColors,
  lightTheme,
  resolveThemeMode,
  THEME_PREFERENCE_SERVICE,
  ThemeProvider,
  toNavigationTheme,
  useTheme,
  useThemeStore,
  type ThemeContextValue,
} from './index';

describe('shared/theme', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const keychainWithHelper = Keychain as typeof Keychain & {
      __resetMockKeychain?: () => void;
    };
    keychainWithHelper.__resetMockKeychain?.();
    useThemeStore.setState({ preference: 'system', isHydrated: false });
  });

  describe('tokens & navigation theme', () => {
    it('defines matching semantic color token keys for light and dark palettes', () => {
      const lightKeys = Object.keys(lightColors).sort();
      const darkKeys = Object.keys(darkColors).sort();
      expect(lightKeys).toEqual(darkKeys);

      for (const key of lightKeys) {
        const tokenKey = key as keyof typeof lightColors;
        expect(typeof lightColors[tokenKey]).toBe('string');
        expect(lightColors[tokenKey].length).toBeGreaterThan(0);
        expect(typeof darkColors[tokenKey]).toBe('string');
        expect(darkColors[tokenKey].length).toBeGreaterThan(0);
      }
    });

    it('resolves theme mode from preference and system color scheme', () => {
      expect(resolveThemeMode('light', 'dark')).toBe('light');
      expect(resolveThemeMode('dark', 'light')).toBe('dark');
      expect(resolveThemeMode('system', 'dark')).toBe('dark');
      expect(resolveThemeMode('system', 'light')).toBe('light');
      expect(resolveThemeMode('system', null)).toBe('light');
      expect(resolveThemeMode('system', undefined)).toBe('light');
    });

    it('maps lightTheme and darkTheme to React Navigation theme objects', () => {
      const navLight = toNavigationTheme(lightTheme);
      expect(navLight.dark).toBe(false);
      expect(navLight.colors.primary).toBe(lightColors.primary);
      expect(navLight.colors.background).toBe(lightColors.background);
      expect(navLight.colors.card).toBe(lightColors.surface);
      expect(navLight.colors.text).toBe(lightColors.textPrimary);

      const navDark = toNavigationTheme(darkTheme);
      expect(navDark.dark).toBe(true);
      expect(navDark.colors.primary).toBe(darkColors.primary);
      expect(navDark.colors.background).toBe(darkColors.background);
      expect(navDark.colors.card).toBe(darkColors.surface);
      expect(navDark.colors.text).toBe(darkColors.textPrimary);
    });
  });

  describe('useThemeStore persistence', () => {
    it('hydrates saved preference from Keychain storage', async () => {
      await Keychain.setGenericPassword('theme_preference', 'dark', {
        service: THEME_PREFERENCE_SERVICE,
      });

      await useThemeStore.getState().loadThemePreference();

      expect(useThemeStore.getState().preference).toBe('dark');
      expect(useThemeStore.getState().isHydrated).toBe(true);
    });

    it('falls back to system if stored preference is invalid or absent', async () => {
      await Keychain.setGenericPassword('theme_preference', 'invalid-mode', {
        service: THEME_PREFERENCE_SERVICE,
      });

      await useThemeStore.getState().loadThemePreference();

      expect(useThemeStore.getState().preference).toBe('system');
      expect(useThemeStore.getState().isHydrated).toBe(true);
    });

    it('saves updated preference to Keychain storage', async () => {
      await useThemeStore.getState().setThemePreference('dark');

      expect(useThemeStore.getState().preference).toBe('dark');
      expect(Keychain.setGenericPassword).toHaveBeenCalledWith(
        'theme_preference',
        'dark',
        { service: THEME_PREFERENCE_SERVICE },
      );
    });
  });

  describe('ThemeProvider & useTheme', () => {
    it('returns default light theme when rendered without ThemeProvider', () => {
      let captured: ThemeContextValue | undefined;

      function Consumer() {
        captured = useTheme();
        return null;
      }

      act(() => {
        ReactTestRenderer.create(<Consumer />);
      });

      expect(captured).toBeDefined();
      expect(captured?.isDark).toBe(false);
      expect(captured?.theme.mode).toBe('light');
      expect(captured?.theme.colors.primary).toBe(lightColors.primary);
    });

    it('switches between light and dark themes inside ThemeProvider', async () => {
      let captured: ThemeContextValue | undefined;

      function Consumer() {
        captured = useTheme();
        return null;
      }

      await act(async () => {
        ReactTestRenderer.create(
          <ThemeProvider>
            <Consumer />
          </ThemeProvider>,
        );
      });

      expect(captured?.isDark).toBe(false);
      expect(captured?.theme.colors.background).toBe(lightColors.background);

      await act(async () => {
        await captured?.setPreference('dark');
      });

      expect(captured?.isDark).toBe(true);
      expect(captured?.preference).toBe('dark');
      expect(captured?.theme.colors.background).toBe(darkColors.background);

      await act(async () => {
        await captured?.setPreference('light');
      });

      expect(captured?.isDark).toBe(false);
      expect(captured?.preference).toBe('light');
    });
  });
});
