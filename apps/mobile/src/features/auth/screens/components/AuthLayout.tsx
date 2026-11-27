import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBadge, AppText } from '../../../../shared/components';
import { useTheme } from '../../../../shared/theme';

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: Props) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { colors, radii, shadows, spacing } = theme;

  const entrance = useRef(new Animated.Value(0)).current;
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    Animated.spring(entrance, {
      toValue: 1,
      damping: 20,
      stiffness: 140,
      mass: 1,
      useNativeDriver: true,
    }).start();

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [entrance]);

  const cardTranslate = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  const topPadding = keyboardVisible
    ? Math.max(insets.top + spacing.sm, spacing.lg)
    : insets.top + spacing.xxl;

  const bottomPadding = Math.max(insets.bottom + spacing.xl, spacing.xxl);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              {
                paddingTop: topPadding,
                paddingBottom: bottomPadding,
                paddingHorizontal: spacing.xl,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View
              style={[
                styles.header,
                keyboardVisible ? styles.headerCompact : null,
              ]}
            >
              <AppBadge
                label="SmartStudy AI"
                tone="primary"
                icon="sparkles"
                style={styles.brandBadge}
              />
              {!keyboardVisible && (
                <AppText
                  variant="supporting"
                  color={colors.textSecondary}
                  align="center"
                >
                  Your intelligent study companion.
                </AppText>
              )}
            </View>

            <Animated.View
              style={[
                styles.card,
                shadows.md,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.xl,
                  padding: spacing.xxl,
                  opacity: entrance,
                  transform: [{ translateY: cardTranslate }],
                },
              ]}
            >
              <AppText variant="screenTitle" style={styles.title}>
                {title}
              </AppText>
              <AppText
                variant="body"
                color={colors.textSecondary}
                style={styles.subtitle}
              >
                {subtitle}
              </AppText>

              <View style={styles.form}>{children}</View>

              {footer}
            </Animated.View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerCompact: {
    marginBottom: 12,
  },
  brandBadge: {
    marginBottom: 8,
  },
  card: {
    width: '100%',
    borderWidth: 1,
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    marginBottom: 4,
  },
  form: {
    marginTop: 20,
  },
});
