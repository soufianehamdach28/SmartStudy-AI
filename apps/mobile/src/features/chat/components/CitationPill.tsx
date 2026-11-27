import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import type { Citation } from '@smartstudy/shared';
import { useTheme } from '../../../shared/theme';

export interface CitationPillProps {
  citation: Citation;
  onPress?: (citation: Citation) => void;
}

export function CitationPill({ citation, onPress }: CitationPillProps) {
  const { theme } = useTheme();
  const { colors, radii } = theme;

  return (
    <TouchableOpacity
      style={[
        styles.pill,
        {
          backgroundColor: colors.primarySoft,
          borderColor: colors.primary,
          borderRadius: radii.full,
        },
      ]}
      onPress={() => onPress?.(citation)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`View source excerpt from page ${citation.page}`}
      accessibilityHint="Opens the exact document excerpt modal"
      testID={`citation-pill-${citation.chunkId}`}
    >
      <Text style={styles.icon}>📄</Text>
      <Text style={[styles.pageText, { color: colors.primary }]}>
        {`Page ${citation.page}`}
      </Text>
      <Text style={[styles.chevron, { color: colors.primary }]}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 6,
  },
  icon: {
    fontSize: 12,
    marginRight: 4,
  },
  pageText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 4,
    lineHeight: 14,
  },
});
