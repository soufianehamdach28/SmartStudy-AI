import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';

export interface OfflineViewProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export function OfflineView({
  title = 'You are offline',
  message = 'Please check your internet connection to access or update this content.',
  onRetry,
  style,
}: OfflineViewProps) {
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
      testID="offline-view"
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.warningSoft,
            marginBottom: spacing.lg,
          },
        ]}
      >
        <Text style={styles.iconText}>📡</Text>
      </View>
      <Text
        style={[
          typography.sectionTitle,
          styles.title,
          { color: colors.warning, marginBottom: spacing.sm },
        ]}
      >
        {title}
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
              backgroundColor: colors.warning,
              borderRadius: radii.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.xxl,
            },
          ]}
          onPress={onRetry}
          activeOpacity={0.8}
          testID="offline-view-retry"
        >
          <Text
            style={[
              typography.bodyMedium,
              styles.retryText,
              { color: colors.textOnPrimary },
            ]}
          >
            Retry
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
