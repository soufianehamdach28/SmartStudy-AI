import React, { forwardRef, useState, type ElementRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
} from 'react-native';
import { AppInput } from '../../../../shared/components';
import { useTheme } from '../../../../shared/theme';

export type AuthInputRef = ElementRef<typeof TextInput>;

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export const AuthInput = forwardRef<AuthInputRef, Props>(
  function AuthInputComponent(
    { label, error, secureTextEntry, ...rest }: Props,
    ref,
  ) {
    const { theme } = useTheme();
    const { colors, spacing } = theme;
    const [hidden, setHidden] = useState(true);

    const toggleAction = secureTextEntry ? (
      <Pressable
        onPress={() => setHidden((h) => !h)}
        hitSlop={8}
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
      >
        <Text style={[styles.toggleText, { color: colors.primary }]}>
          {hidden ? 'Show' : 'Hide'}
        </Text>
      </Pressable>
    ) : undefined;

    return (
      <AppInput
        ref={ref}
        label={label}
        error={error}
        secureTextEntry={secureTextEntry ? hidden : false}
        rightAction={toggleAction}
        containerStyle={{ marginBottom: spacing.lg }}
        {...rest}
      />
    );
  },
);

const styles = StyleSheet.create({
  toggle: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
