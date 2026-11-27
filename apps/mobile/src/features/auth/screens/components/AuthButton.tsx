import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AppButton } from '../../../../shared/components';
import { useTheme } from '../../../../shared/theme';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
};

export function PrimaryButton({
  label,
  onPress,
  loading = false,
}: PrimaryButtonProps) {
  return (
    <AppButton
      label={label}
      onPress={onPress}
      loading={loading}
      variant="primary"
      size="lg"
      fullWidth
    />
  );
}

type AuthLinkProps = {
  prefix: string;
  action: string;
  onPress: () => void;
};

export function AuthLink({ prefix, action, onPress }: AuthLinkProps) {
  const { theme } = useTheme();
  const { colors } = theme;

  return (
    <Pressable
      onPress={onPress}
      style={styles.link}
      accessibilityRole="link"
      accessibilityLabel={`${prefix} ${action}`}
    >
      <Text style={[styles.linkText, { color: colors.textSecondary }]}>
        {prefix}{' '}
        <Text style={[styles.linkAction, { color: colors.primary }]}>
          {action}
        </Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'center',
    marginTop: 20,
    padding: 8,
  },
  linkText: {
    fontSize: 15,
  },
  linkAction: {
    fontWeight: '700',
  },
});
