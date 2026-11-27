import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useTheme } from '../theme';

export interface OfflineBannerProps {
  message?: string;
  style?: ViewStyle;
}

export function OfflineBanner({
  message = 'No internet connection. Viewing cached content.',
  style,
}: OfflineBannerProps) {
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  if (!isOffline) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.warning,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.lg,
        },
        style,
      ]}
      testID="offline-banner"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.icon, { marginRight: spacing.sm }]}>📡</Text>
      <Text
        style={[
          typography.supporting,
          styles.text,
          { color: colors.textOnPrimary },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 14,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
});
