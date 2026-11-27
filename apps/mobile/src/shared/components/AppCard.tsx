import React, { type ReactNode } from 'react';
import {
  Pressable,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme, type SpacingScale } from '../theme';

export type AppCardVariant = 'elevated' | 'outlined' | 'subtle';

export interface AppCardProps {
  children: ReactNode;
  variant?: AppCardVariant;
  padding?: keyof SpacingScale;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppCard({
  children,
  variant = 'outlined',
  padding = 'lg',
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: AppCardProps) {
  const { theme } = useTheme();
  const { colors, radii, shadows, spacing } = theme;

  const variantStyle: ViewStyle = (() => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
          borderWidth: 1,
          ...shadows.sm,
        };
      case 'subtle':
        return {
          backgroundColor: colors.surfaceSecondary,
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'outlined':
      default:
        return {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
        };
    }
  })();

  const baseStyle: ViewStyle = {
    borderRadius: radii.lg,
    padding: spacing[padding],
    ...variantStyle,
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        testID={testID}
        style={({ pressed }) => [
          baseStyle,
          pressed && !disabled ? { opacity: 0.88 } : null,
          disabled ? { opacity: 0.5 } : null,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[baseStyle, style]} testID={testID}>
      {children}
    </View>
  );
}
