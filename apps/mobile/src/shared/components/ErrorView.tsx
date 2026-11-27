import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';

export interface ErrorViewProps {
  message: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export function ErrorView({ message, onRetry, style }: ErrorViewProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography } = theme;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          padding: spacing.xxxl,
        },
        style,
      ]}
      testID="error-view"
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.dangerSoft,
            marginBottom: spacing.lg,
          },
        ]}
      >
        <Text style={styles.iconText}>⚠️</Text>
      </View>
      <Text
        style={[
          typography.sectionTitle,
          styles.title,
          { color: colors.danger, marginBottom: spacing.sm },
        ]}
      >
        Something went wrong
      </Text>
      <Text
        style={[
          typography.body,
          styles.message,
          { color: colors.textSecondary, marginBottom: spacing.xl },
        ]}
      >
        {message}
      </Text>
      {Boolean(onRetry) && (
        <TouchableOpacity
          style={[
            styles.retryButton,
            {
              backgroundColor: colors.danger,
              borderRadius: radii.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.xxl,
            },
          ]}
          onPress={onRetry}
          activeOpacity={0.8}
          testID="error-view-retry"
        >
          <Text
            style={[
              typography.bodyMedium,
              styles.retryText,
              { color: colors.textOnPrimary },
            ]}
          >
            Try again
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 28,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryText: {
    fontWeight: '600',
  },
});
