import React from 'react';
import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

export type AppIconButtonVariant =
  | 'default'
  | 'surface'
  | 'primarySoft'
  | 'dangerSoft';

export interface AppIconButtonProps {
  icon: AppIconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: AppIconButtonVariant;
  size?: number;
  iconColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppIconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'default',
  size = 44,
  iconColor,
  disabled = false,
  style,
  testID,
}: AppIconButtonProps) {
  const { theme } = useTheme();
  const { colors, radii } = theme;

  const getColors = (pressed: boolean) => {
    switch (variant) {
      case 'surface':
        return {
          backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          defaultIconColor: colors.textPrimary,
        };
      case 'primarySoft':
        return {
          backgroundColor: colors.primarySoft,
          borderColor: 'transparent',
          borderWidth: 0,
          defaultIconColor: colors.primary,
        };
      case 'dangerSoft':
        return {
          backgroundColor: colors.dangerSoft,
          borderColor: 'transparent',
          borderWidth: 0,
          defaultIconColor: colors.danger,
        };
      case 'default':
      default:
        return {
          backgroundColor: pressed ? colors.surfaceSecondary : 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
          defaultIconColor: colors.textPrimary,
        };
    }
  };

  const resolvedVisuals = getColors(false);
  const resolvedIconColor = iconColor ?? resolvedVisuals.defaultIconColor;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={6}
      testID={testID}
      style={({ pressed }) => {
        const current = getColors(pressed && !disabled);
        return [
          styles.button,
          {
            width: Math.max(size, 44),
            height: Math.max(size, 44),
            borderRadius: radii.md,
            backgroundColor: current.backgroundColor,
            borderColor: current.borderColor,
            borderWidth: current.borderWidth,
          },
          disabled ? styles.disabled : null,
          style,
        ];
      }}
    >
      <AppIcon
        name={icon}
        size={Math.round(size * 0.44)}
        color={resolvedIconColor}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
});
