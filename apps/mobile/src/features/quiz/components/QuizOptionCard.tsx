import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../../shared/theme';

interface QuizOptionCardProps {
  label: string;
  optionText: string;
  isSelected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  testID?: string;
}

export function QuizOptionCard({
  label,
  optionText,
  isSelected,
  onSelect,
  disabled = false,
  testID,
}: QuizOptionCardProps) {
  const { theme } = useTheme();
  const { colors, radii, shadows } = theme;

  const cardBg = isSelected ? colors.primarySoft : colors.surface;
  const cardBorder = isSelected ? colors.primary : colors.border;
  const badgeBg = isSelected ? colors.primary : colors.surfaceSecondary;
  const badgeTextColor = isSelected ? colors.textOnPrimary : colors.textSecondary;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onSelect}
      disabled={disabled}
      style={[
        styles.card,
        {
          backgroundColor: cardBg,
          borderColor: cardBorder,
          borderRadius: radii.lg,
          ...shadows.sm,
        },
        disabled && styles.cardDisabled,
      ]}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected, disabled }}
      accessibilityLabel={`Option ${label}: ${optionText}`}
      testID={testID ?? `quiz-option-${label}`}
    >
      <View style={[styles.badge, { backgroundColor: badgeBg }]}>
        <Text style={[styles.badgeText, { color: badgeTextColor }]}>
          {label}
        </Text>
      </View>
      <Text
        style={[
          styles.optionText,
          { color: colors.textPrimary },
          isSelected && styles.optionTextSelected,
        ]}
      >
        {optionText}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
  },
  cardDisabled: {
    opacity: 0.7,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  optionTextSelected: {
    fontWeight: '600',
  },
});
