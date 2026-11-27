import { create } from 'zustand';
import * as Keychain from 'react-native-keychain';
import type { ThemePreference } from './themes';

export const THEME_PREFERENCE_SERVICE = 'com.smartstudy.theme_preference';
const THEME_PREFERENCE_USERNAME = 'theme_preference';

const VALID_PREFERENCES: ReadonlyArray<ThemePreference> = [
  'system',
  'light',
  'dark',
];

function isValidThemePreference(value: unknown): value is ThemePreference {
  return (
    typeof value === 'string' &&
    (VALID_PREFERENCES as ReadonlyArray<string>).includes(value)
  );
}

export interface ThemeStoreState {
  preference: ThemePreference;
  isHydrated: boolean;
  loadThemePreference: () => Promise<void>;
  setThemePreference: (preference: ThemePreference) => Promise<void>;
}

export const useThemeStore = create<ThemeStoreState>((set) => ({
  preference: 'system',
  isHydrated: false,

  loadThemePreference: async () => {
    try {
      const credentials = await Keychain.getGenericPassword({
        service: THEME_PREFERENCE_SERVICE,
      });

      if (credentials && isValidThemePreference(credentials.password)) {
        set({ preference: credentials.password, isHydrated: true });
        return;
      }
    } catch {
      // Fallback to 'system' if storage read fails
    }

    set({ isHydrated: true });
  },

  setThemePreference: async (preference: ThemePreference) => {
    set({ preference });
    try {
      await Keychain.setGenericPassword(
        THEME_PREFERENCE_USERNAME,
        preference,
        {
          service: THEME_PREFERENCE_SERVICE,
        },
      );
    } catch {
      // Keep in-memory state even if storage write fails
    }
  },
}));
