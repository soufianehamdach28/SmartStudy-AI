import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

export type AppButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';
export type AppButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: AppIconName;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  fullWidth = false,
  style,
  testID,
  accessibilityLabel,
}: AppButtonProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;
  const isDisabled = disabled || loading;

  const getContainerColors = (pressed: boolean) => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'secondary':
        return {
          backgroundColor: pressed
            ? colors.border
            : colors.surfaceSecondary,
          borderColor: colors.border,
          borderWidth: 1,
        };
      case 'outline':
        return {
          backgroundColor: pressed ? colors.primarySoft : 'transparent',
          borderColor: colors.borderStrong,
          borderWidth: 1,
        };
      case 'ghost':
        return {
          backgroundColor: pressed ? colors.surfaceSecondary : 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
        };
      case 'danger':
        return {
          backgroundColor: colors.danger,
          borderColor: 'transparent',
          borderWidth: 0,
        };
    }
  };

  const getTextColor = (): string => {
    switch (variant) {
      case 'primary':
      case 'danger':
        return colors.textOnPrimary;
      case 'secondary':
      case 'outline':
        return colors.textPrimary;
      case 'ghost':
        return colors.primary;
    }
  };

  const sizeStyles: Record<
    AppButtonSize,
    { minHeight: number; paddingHorizontal: number; fontSize: number }
  > = {
    sm: {
      minHeight: 40,
      paddingHorizontal: spacing.md,
      fontSize: 13,
    },
    md: {
      minHeight: 46,
      paddingHorizontal: spacing.lg,
      fontSize: 15,
    },
    lg: {
      minHeight: 52,
      paddingHorizontal: spacing.xl,
      fontSize: 16,
    },
  };

  const currentSize = sizeStyles[size];
  const textColor = getTextColor();

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      hitSlop={size === 'sm' ? { top: 4, bottom: 4, left: 4, right: 4 } : undefined}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: currentSize.minHeight,
          paddingHorizontal: currentSize.paddingHorizontal,
          borderRadius: radii.md,
        },
        getContainerColors(pressed && !isDisabled),
        fullWidth ? styles.fullWidth : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor}
          testID={testID ? `${testID}-loader` : 'app-button-loader'}
        />
      ) : (
        <View style={styles.contentRow}>
          {leftIcon ? (
            <AppIcon
              name={leftIcon}
              size={currentSize.fontSize + 2}
              color={textColor}
              style={{ marginRight: spacing.sm }}
            />
          ) : null}
          <Text
            style={[
              styles.label,
              {
                color: textColor,
                fontSize: currentSize.fontSize,
              },
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
  },
});
