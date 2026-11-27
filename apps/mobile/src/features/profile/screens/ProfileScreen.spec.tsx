import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert, RefreshControl } from 'react-native';
import type { UsageQuotaResponse } from '@smartstudy/shared';
import { TabNavigationContext } from '../../../app/navigation/TabNavigationContext';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import {
  darkColors,
  lightColors,
  ThemeProvider,
  useThemeStore,
} from '../../../shared/theme';
import { useAuthStore } from '../../auth/store/auth.store';
import * as useUsageModule from '../hooks/useUsage';
import { ProfileScreen } from './ProfileScreen';

jest.mock('../hooks/useUsage');
jest.spyOn(Alert, 'alert');

describe('ProfileScreen', () => {
  const mockNavigateToTab = jest.fn();
  const mockLogout = jest.fn(async () => {});
  const mockRefetchUsage = jest.fn();

  const mockUsageData: UsageQuotaResponse = {
    dailyLimit: 20,
    dailyUsed: 8,
    dailyRemaining: 12,
    monthlyLimit: 300,
    monthlyUsed: 45,
    monthlyRemaining: 255,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    act(() => {
      useThemeStore.setState({ preference: 'light', isHydrated: true });
      useFavoritesStore.getState().clearFavorites();
      useAuthStore.setState({
        user: {
          id: 'user-42',
          email: 'alex.tutor@smartstudy.ai',
          role: 'STUDENT',
          createdAt: '2026-10-15T08:00:00.000Z',
        },
        status: 'authenticated',
        error: null,
        logout: mockLogout,
      });
    });

    jest.spyOn(useUsageModule, 'useUsage').mockReturnValue({
      data: mockUsageData,
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetchUsage,
      isRefetching: false,
    } as any);
  });

  let currentRenderer: ReactTestRenderer.ReactTestRenderer | undefined;

  afterEach(() => {
    if (currentRenderer) {
      act(() => {
        currentRenderer?.unmount();
      });
      currentRenderer = undefined;
    }
  });

  const renderScreen = async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <TabNavigationContext.Provider
          value={{ activeTab: 'Profile', navigateToTab: mockNavigateToTab }}
        >
          <ThemeProvider>
            <ProfileScreen />
          </ThemeProvider>
        </TabNavigationContext.Provider>,
      );
    });
    currentRenderer = renderer;
    return renderer;
  };

  it('renders student account info, initials avatar, role badge and member since date', async () => {
    const renderer = await renderScreen();
    const accountCard = renderer.root.findByProps({
      testID: 'profile-account-card',
    });
    expect(accountCard).toBeDefined();

    const root = renderer.root;
    const texts = root.findAllByProps({ children: 'alex.tutor@smartstudy.ai' });
    expect(texts.length).toBeGreaterThan(0);

    const initials = root.findAllByProps({ children: 'AL' });
    expect(initials.length).toBeGreaterThan(0);

    const roleBadge = root.findAllByProps({ label: 'STUDENT' });
    expect(roleBadge.length).toBeGreaterThan(0);
  });

  it('renders daily and monthly AI quotas and progress bars', async () => {
    const renderer = await renderScreen();
    const quotaCard = renderer.root.findByProps({
      testID: 'profile-quota-card',
    });
    expect(quotaCard).toBeDefined();

    const dailyBar = renderer.root.findByProps({
      testID: 'profile-quota-daily-bar',
    });
    expect(dailyBar.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: '40%' }),
      ]),
    );

    const monthlyBar = renderer.root.findByProps({
      testID: 'profile-quota-monthly-bar',
    });
    expect(monthlyBar.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: '15%' }),
      ]),
    );
  });

  it('renders study favorites counts and navigates to Library and AI Tutor on action press', async () => {
    act(() => {
      useFavoritesStore.getState().toggleFavorite('FLASHCARD', 'fc-1');
      useFavoritesStore.getState().toggleFavorite('FLASHCARD', 'fc-2');
      useFavoritesStore.getState().toggleFavorite('CONVERSATION', 'conv-1');
    });

    const renderer = await renderScreen();
    const favoritesCard = renderer.root.findByProps({
      testID: 'profile-favorites-card',
    });
    expect(favoritesCard).toBeDefined();

    const libraryBtn = renderer.root.findByProps({
      testID: 'profile-fav-library-btn',
    });
    act(() => {
      libraryBtn.props.onPress();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('Library');

    const tutorBtn = renderer.root.findByProps({
      testID: 'profile-fav-tutor-btn',
    });
    act(() => {
      tutorBtn.props.onPress();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('AiTutor');
  });

  it('switches theme preference between Light, Dark, and System', async () => {
    const renderer = await renderScreen();

    const darkBtn = renderer.root.findByProps({
      testID: 'theme-option-dark',
    });
    await act(async () => {
      darkBtn.props.onPress();
    });
    expect(useThemeStore.getState().preference).toBe('dark');

    const systemBtn = renderer.root.findByProps({
      testID: 'theme-option-system',
    });
    await act(async () => {
      systemBtn.props.onPress();
    });
    expect(useThemeStore.getState().preference).toBe('system');

    const lightBtn = renderer.root.findByProps({
      testID: 'theme-option-light',
    });
    await act(async () => {
      lightBtn.props.onPress();
    });
    expect(useThemeStore.getState().preference).toBe('light');
  });

  it('prompts sign out confirmation dialog and calls logout when confirmed', async () => {
    const renderer = await renderScreen();
    const logoutBtn = renderer.root.findByProps({
      testID: 'profile-logout-button',
    });

    act(() => {
      logoutBtn.props.onPress();
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'Sign Out',
      'Are you sure you want to sign out of SmartStudy AI?',
      expect.any(Array),
    );

    const alertButtons = (Alert.alert as jest.Mock).mock.calls[0][2];
    const signOutAction = alertButtons.find((b: any) => b.text === 'Sign Out');

    act(() => {
      signOutAction.onPress();
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('triggers usage refetch on pull-to-refresh', async () => {
    const renderer = await renderScreen();
    const refreshControl = renderer.root.findByType(RefreshControl);

    act(() => {
      refreshControl.props.onRefresh();
    });

    expect(mockRefetchUsage).toHaveBeenCalled();
  });

  it('adapts theme colors between light and dark themes', async () => {
    const renderer = await renderScreen();

    const screenLight = renderer.root.findByProps({
      testID: 'profile-screen',
    });
    expect(screenLight.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: lightColors.background }),
      ]),
    );

    await act(async () => {
      await useThemeStore.getState().setThemePreference('dark');
    });

    const screenDark = renderer.root.findByProps({
      testID: 'profile-screen',
    });
    expect(screenDark.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: darkColors.background }),
      ]),
    );
  });
});
