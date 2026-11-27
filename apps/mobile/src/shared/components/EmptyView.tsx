import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIcon, type AppIconName } from './AppIcon';

export interface EmptyViewProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: AppIconName;
  style?: ViewStyle;
}

export function EmptyView({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  style,
}: EmptyViewProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography } = theme;

  const isTutor = icon === 'tutor';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          padding: spacing.xxxl,
        },
        style,
      ]}
      testID="empty-view"
    >
      {isTutor ? (
        <View style={styles.glowingOrbContainer}>
          <View
            style={[
              styles.outerRing,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.full,
              },
            ]}
          >
            <View
              style={[
                styles.middleRing,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.full,
                },
              ]}
            >
              <View
                style={[
                  styles.centerCircle,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radii.full,
                  },
                ]}
              >
                <AppIcon name="tutor" size={28} color={colors.textOnPrimary} />
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radii.full,
              marginBottom: spacing.lg,
            },
          ]}
        >
          <AppIcon
            name={icon ?? 'document'}
            size={24}
            color={colors.primary}
          />
        </View>
      )}

      <Text
        style={[
          typography.sectionTitle,
          styles.title,
          { color: colors.textPrimary, marginBottom: spacing.sm },
        ]}
      >
        {title}
      </Text>
      {Boolean(description) && (
        <Text
          style={[
            typography.body,
            styles.description,
            { color: colors.textSecondary, marginBottom: spacing.xl },
          ]}
        >
          {description}
        </Text>
      )}
      {Boolean(actionLabel && onAction) && (
        <TouchableOpacity
          style={[
            styles.actionButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radii.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.xxl,
            },
          ]}
          onPress={onAction}
          activeOpacity={0.8}
          testID="empty-view-action"
        >
          <Text
            style={[
              typography.bodyMedium,
              styles.actionText,
              { color: colors.textOnPrimary },
            ]}
          >
            {actionLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowingOrbContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  outerRing: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
  },
  middleRing: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCircle: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    maxWidth: 320,
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontWeight: '600',
  },
});
