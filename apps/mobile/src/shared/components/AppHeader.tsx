import React, { type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIconButton } from './AppIconButton';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightActions?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppHeader({
  title,
  subtitle,
  onBack,
  rightActions,
  style,
  testID,
}: AppHeaderProps) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
        },
        style,
      ]}
      testID={testID}
    >
      {onBack ? (
        <AppIconButton
          icon="back"
          onPress={onBack}
          accessibilityLabel="Go back"
          style={{ marginRight: spacing.xs }}
          testID={testID ? `${testID}-back` : 'app-header-back'}
        />
      ) : null}

      <View style={styles.titleContainer}>
        <Text
          style={[typography.cardTitle, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[typography.supporting, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightActions ? <View style={styles.right}>{rightActions}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    borderBottomWidth: 1,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
});
