import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  darkColors,
  lightColors,
  ThemeProvider,
  useThemeStore,
} from '../../../shared/theme';
import { WelcomeScreen } from './WelcomeScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

describe('WelcomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.setState({ preference: 'light', isHydrated: true });
  });

  const renderScreen = async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <ThemeProvider>
            <WelcomeScreen />
          </ThemeProvider>
        </SafeAreaProvider>,
      );
    });
    return renderer;
  };

  it('renders brand headline, feature highlights, and action buttons', async () => {
    const renderer = await renderScreen();
    const root = renderer.root;

    const allTexts = root.findAllByType('Text' as any).map((n) => n.props.children);
    expect(allTexts).toContain('Your AI-powered learning companion');
    expect(allTexts).toContain('Concise Summaries');
    expect(allTexts).toContain('Flashcards & Quizzes');
    expect(allTexts).toContain('Cited AI Tutor');

    expect(
      root.findByProps({ testID: 'welcome-get-started-button' }),
    ).toBeDefined();
    expect(root.findByProps({ testID: 'welcome-sign-in-button' })).toBeDefined();
  });

  it('navigates to Register when Get started button is pressed', async () => {
    const renderer = await renderScreen();
    const btn = renderer.root.findByProps({
      testID: 'welcome-get-started-button',
    });

    act(() => {
      btn.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Register');
  });

  it('navigates to Login when sign-in button is pressed', async () => {
    const renderer = await renderScreen();
    const btn = renderer.root.findByProps({
      testID: 'welcome-sign-in-button',
    });

    act(() => {
      btn.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Login');
  });

  it('adapts background colors cleanly between light and dark themes', async () => {
    const renderer = await renderScreen();
    const screenLight = renderer.root.findByProps({ testID: 'welcome-screen' });
    expect(screenLight.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: lightColors.background }),
      ]),
    );

    await act(async () => {
      await useThemeStore.getState().setThemePreference('dark');
    });

    const screenDark = renderer.root.findByProps({ testID: 'welcome-screen' });
    expect(screenDark.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: darkColors.background }),
      ]),
    );
  });
});
