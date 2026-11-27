import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

export type AppBadgeTone =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral';

export interface AppBadgeProps {
  label: string;
  tone?: AppBadgeTone;
  icon?: AppIconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppBadge({
  label,
  tone = 'neutral',
  icon,
  style,
  testID,
}: AppBadgeProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography } = theme;

  const toneColors = (() => {
    switch (tone) {
      case 'primary':
        return { bg: colors.primarySoft, fg: colors.primary };
      case 'success':
        return { bg: colors.successSoft, fg: colors.success };
      case 'warning':
        return { bg: colors.warningSoft, fg: colors.warning };
      case 'danger':
        return { bg: colors.dangerSoft, fg: colors.danger };
      case 'neutral':
      default:
        return { bg: colors.surfaceSecondary, fg: colors.textSecondary };
    }
  })();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: toneColors.bg,
          borderRadius: radii.full,
          paddingHorizontal: spacing.sm + 2,
          paddingVertical: spacing.xs,
        },
        style,
      ]}
      testID={testID}
    >
      {icon ? (
        <AppIcon
          name={icon}
          size={12}
          color={toneColors.fg}
          style={{ marginRight: spacing.xs }}
        />
      ) : null}
      <Text style={[typography.metadata, { color: toneColors.fg }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
