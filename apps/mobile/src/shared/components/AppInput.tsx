import React, {
  forwardRef,
  useState,
  type ElementRef,
  type ReactNode,
} from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

export type AppInputRef = ElementRef<typeof TextInput>;

export interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  helperText?: string;
  leftIcon?: AppIconName;
  rightAction?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

export const AppInput = forwardRef<AppInputRef, AppInputProps>(
  function AppInputComponent(
  {
    label,
    error,
    helperText,
    leftIcon,
    rightAction,
    containerStyle,
    style,
    onFocus,
    onBlur,
    editable = true,
    testID,
    ...rest
  },
  ref,
) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography } = theme;
  const [focused, setFocused] = useState(false);

  const hasError = Boolean(error && error.trim().length > 0);
  const borderColor = hasError
    ? colors.danger
    : focused
      ? colors.primary
      : colors.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text
          style={[
            typography.supporting,
            styles.label,
            { color: colors.textSecondary, marginBottom: spacing.xs },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: editable
              ? colors.surface
              : colors.surfaceSecondary,
            borderColor,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
          },
        ]}
      >
        {leftIcon ? (
          <AppIcon
            name={leftIcon}
            size={18}
            color={focused ? colors.primary : colors.textMuted}
            style={{ marginRight: spacing.sm }}
          />
        ) : null}

        <TextInput
          ref={ref}
          editable={editable}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            typography.body,
            styles.input,
            {
              color: colors.textPrimary,
              paddingVertical: spacing.md,
            },
            style,
          ]}
          testID={testID}
          {...rest}
        />

        {rightAction ? (
          <View style={{ marginLeft: spacing.sm }}>{rightAction}</View>
        ) : null}
      </View>

      {hasError ? (
        <Text
          style={[
            typography.supporting,
            { color: colors.danger, marginTop: spacing.xs },
          ]}
          accessibilityRole="alert"
          testID={testID ? `${testID}-error` : 'app-input-error'}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            typography.supporting,
            { color: colors.textMuted, marginTop: spacing.xs },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
  },
});
