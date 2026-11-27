import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../../features/auth/store/auth.store';
import {
  darkColors,
  lightColors,
  ThemeProvider,
  useThemeStore,
} from '../../shared/theme';
import { MainTabNavigator } from './MainTabNavigator';

jest.mock('../../features/home/screens/HomeScreen', () => {
  const { View } = require('react-native');
  return {
    HomeScreen: () => <View testID="home-screen-mock" />,
  };
});

jest.mock('../../features/documents/screens/DocumentsScreen', () => {
  const { View } = require('react-native');
  return {
    DocumentsScreen: () => <View testID="documents-screen-mock" />,
  };
});

jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
    }),
  };
});

jest.mock('../../features/chat/hooks/useChat', () => ({
  useConversations: () => ({
    data: { items: [], total: 0 },
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
    isRefetching: false,
  }),
  useDeleteConversation: () => ({
    mutateAsync: jest.fn(),
  }),
}));

jest.mock('../../features/documents/hooks/useDocuments', () => ({
  useDocuments: () => ({
    data: { items: [], total: 0 },
    isLoading: false,
    refetch: jest.fn(),
    isRefetching: false,
  }),
}));

jest.mock('../../features/profile/hooks/useUsage', () => ({
  useUsage: () => ({
    data: {
      dailyLimit: 20,
      dailyUsed: 5,
      dailyRemaining: 15,
      monthlyLimit: 300,
      monthlyUsed: 25,
      monthlyRemaining: 275,
    },
    isLoading: false,
    refetch: jest.fn(),
    isRefetching: false,
  }),
}));

jest.spyOn(Alert, 'alert');

describe('MainTabNavigator', () => {
  const mockLogout = jest.fn(async () => {});

  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.setState({ preference: 'light', isHydrated: true });
    act(() => {
      useAuthStore.setState({
        user: {
          id: 'user-1',
          email: 'student@smartstudy.ai',
          role: 'STUDENT',
          createdAt: '2026-11-01T00:00:00.000Z',
        },
        status: 'authenticated',
        error: null,
        logout: mockLogout,
      });
    });
  });

  const renderTabs = async (initialTab?: 'Home' | 'Library' | 'AiTutor' | 'Profile') => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 16 },
          }}
        >
          <ThemeProvider>
            <MainTabNavigator
              route={
                initialTab
                  ? ({
                      key: 'MainTabs',
                      name: 'MainTabs',
                      params: { initialTab },
                    } as any)
                  : undefined
              }
            />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });
    return renderer;
  };

  it('renders all four bottom tabs with Home active by default', async () => {
    const renderer = await renderTabs();
    const root = renderer.root;

    const homeBtn = root.findByProps({ testID: 'tab-button-Home' });
    const libraryBtn = root.findByProps({ testID: 'tab-button-Library' });
    const tutorBtn = root.findByProps({ testID: 'tab-button-AiTutor' });
    const profileBtn = root.findByProps({ testID: 'tab-button-Profile' });

    expect(homeBtn.props.accessibilityState).toEqual({ selected: true });
    expect(libraryBtn.props.accessibilityState).toEqual({ selected: false });
    expect(tutorBtn.props.accessibilityState).toEqual({ selected: false });
    expect(profileBtn.props.accessibilityState).toEqual({ selected: false });
    expect(root.findByProps({ testID: 'tab-pane-Home' })).toBeDefined();
    expect(root.findAllByProps({ testID: 'tab-pane-Library' })).toHaveLength(0);
  });

  it('switches active tab when pressing Library, AiTutor, and Profile buttons', async () => {
    const renderer = await renderTabs();
    const root = renderer.root;

    act(() => {
      root.findByProps({ testID: 'tab-button-Library' }).props.onPress();
    });
    expect(
      root.findByProps({ testID: 'tab-button-Library' }).props
        .accessibilityState,
    ).toEqual({ selected: true });
    expect(root.findByProps({ testID: 'documents-screen-mock' })).toBeDefined();

    act(() => {
      root.findByProps({ testID: 'tab-button-AiTutor' }).props.onPress();
    });
    expect(root.findByProps({ testID: 'ai-tutor-screen' })).toBeDefined();

    act(() => {
      root.findByProps({ testID: 'tab-button-Profile' }).props.onPress();
    });
    expect(root.findByProps({ testID: 'profile-screen' })).toBeDefined();
  });

  it('supports programmatic tab switching via useTabNavigation from AiTutor empty action', async () => {
    const renderer = await renderTabs('AiTutor');
    const root = renderer.root;

    expect(
      root.findByProps({ testID: 'tab-button-AiTutor' }).props
        .accessibilityState,
    ).toEqual({ selected: true });

    const browseLibraryBtn = root.findByProps({ testID: 'empty-view-action' });
    act(() => {
      browseLibraryBtn.props.onPress();
    });

    expect(
      root.findByProps({ testID: 'tab-button-Library' }).props
        .accessibilityState,
    ).toEqual({ selected: true });
    expect(root.findByProps({ testID: 'documents-screen-mock' })).toBeDefined();
  });

  it('switches theme and triggers logout from the Profile tab', async () => {
    const renderer = await renderTabs('Profile');
    const root = renderer.root;

    const tabBarLight = root.findByProps({ testID: 'main-tab-bar' });
    expect(tabBarLight.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: lightColors.surface }),
      ]),
    );

    await act(async () => {
      root.findByProps({ testID: 'theme-option-dark' }).props.onPress();
    });

    expect(useThemeStore.getState().preference).toBe('dark');
    const tabBarDark = root.findByProps({ testID: 'main-tab-bar' });
    expect(tabBarDark.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: darkColors.surface }),
      ]),
    );

    act(() => {
      root.findByProps({ testID: 'profile-logout-button' }).props.onPress();
    });

    const alertButtons = (Alert.alert as jest.Mock).mock?.calls?.[0]?.[2];
    const signOutBtn = alertButtons?.find((b: any) => b.text === 'Sign Out');
    if (signOutBtn) {
      act(() => {
        signOutBtn.onPress();
      });
    }

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
