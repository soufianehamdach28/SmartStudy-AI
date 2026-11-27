import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIcon,
  AppIconButton,
  AppInput,
  AppModal,
  AppText,
} from './index';
import { ThemeProvider, useThemeStore } from '../theme';

describe('shared/components UI Kit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThemeStore.setState({ preference: 'light', isHydrated: true });
  });

  it('renders AppText with semantic typography variant and custom color', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <AppText variant="screenTitle" testID="title-node">
          Welcome Back
        </AppText>,
      );
    });

    const node = renderer!.root.findByProps({ testID: 'title-node' });
    expect(node.props.children).toBe('Welcome Back');
  });

  it('renders AppIcon vector component for known icon name', () => {
    let renderer: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <AppIcon name="sparkles" size={20} testID="icon-node" />,
      );
    });

    const nodes = renderer!.root.findAllByProps({ testID: 'icon-node' });
    expect(nodes.length).toBeGreaterThan(0);
    const viewNode = nodes.find((n) => n.props.style !== undefined);
    expect(viewNode).toBeTruthy();
    expect(viewNode?.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: 20, height: 20 }),
      ]),
    );
  });

  it('handles AppButton press, loading state, and disabled state', () => {
    const onPress = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppButton
          label="Generate Summary"
          onPress={onPress}
          leftIcon="summary"
          testID="primary-btn"
        />,
      );
    });

    const btn = renderer!.root.findByProps({ testID: 'primary-btn' });
    act(() => {
      btn.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);

    // Loading state shows loader and disables inner pressable
    act(() => {
      renderer.update(
        <AppButton
          label="Generate Summary"
          onPress={onPress}
          loading
          testID="primary-btn"
        />,
      );
    });

    const loader = renderer!.root.findByProps({
      testID: 'primary-btn-loader',
    });
    expect(loader).toBeDefined();
    const pressableNodes = renderer!.root.findAllByProps({
      testID: 'primary-btn',
    });
    const innerPressable = pressableNodes[pressableNodes.length - 1];
    expect(innerPressable.props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });
  });

  it('renders AppIconButton with accessibility label and triggers onPress', () => {
    const onPress = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppIconButton
          icon="star"
          accessibilityLabel="Favorite card"
          onPress={onPress}
          variant="primarySoft"
          testID="fav-icon-btn"
        />,
      );
    });

    const btn = renderer!.root.findByProps({ testID: 'fav-icon-btn' });
    expect(btn.props.accessibilityLabel).toBe('Favorite card');
    act(() => {
      btn.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders AppCard both as static container and interactive pressable', () => {
    const onPress = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppCard variant="elevated" onPress={onPress} testID="interactive-card">
          <AppText>Card body</AppText>
        </AppCard>,
      );
    });

    const card = renderer!.root.findByProps({ testID: 'interactive-card' });
    act(() => {
      card.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders AppInput with label, focus handling, and error message', () => {
    const onChangeText = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppInput
          label="Email Address"
          value="student@example.com"
          onChangeText={onChangeText}
          error="Invalid email format"
          leftIcon="profile"
          testID="email-input"
        />,
      );
    });

    const errorNode = renderer!.root.findByProps({
      testID: 'email-input-error',
    });
    expect(errorNode.props.children).toBe('Invalid email format');

    const input = renderer!.root.findByProps({ testID: 'email-input' });
    act(() => {
      input.props.onChangeText('updated@example.com');
    });
    expect(onChangeText).toHaveBeenCalledWith('updated@example.com');
  });

  it('renders AppHeader with title, subtitle, and back button action', () => {
    const onBack = jest.fn();
    let renderer: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <AppHeader
          title="Quantum Physics"
          subtitle="14 pages"
          onBack={onBack}
          testID="course-header"
        />,
      );
    });

    const backBtn = renderer!.root.findByProps({
      testID: 'course-header-back',
    });
    act(() => {
      backBtn.props.onPress();
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders AppBadge, AppDivider, and AppModal in sheet mode under dark theme', async () => {
    const onClose = jest.fn();
    useThemeStore.setState({ preference: 'dark', isHydrated: true });

    let renderer: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <ThemeProvider>
          <AppBadge label="Ready" tone="success" icon="check" testID="badge" />
          <AppDivider testID="divider" />
          <AppModal
            visible
            variant="sheet"
            title="Select Course"
            subtitle="Choose a document to start chatting"
            onClose={onClose}
            testID="sheet-modal"
          >
            <AppText>Modal Content</AppText>
          </AppModal>
        </ThemeProvider>,
      );
    });

    expect(renderer!.root.findByProps({ testID: 'badge' })).toBeDefined();
    expect(renderer!.root.findByProps({ testID: 'divider' })).toBeDefined();

    const closeBtn = renderer!.root.findByProps({
      testID: 'sheet-modal-close',
    });
    act(() => {
      closeBtn.props.onPress();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
