import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';

export interface LoadingViewProps {
  message?: string;
  style?: ViewStyle;
}

export function LoadingView({
  message = 'Loading documents...',
  style,
}: LoadingViewProps) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          padding: spacing.xxl,
        },
        style,
      ]}
      testID="loading-view"
    >
      <ActivityIndicator size="large" color={colors.primary} />
      {Boolean(message) && (
        <Text
          style={[
            typography.body,
            styles.message,
            { color: colors.textSecondary, marginTop: spacing.md },
          ]}
        >
          {message}
        </Text>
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
  message: {
    textAlign: 'center',
  },
});
