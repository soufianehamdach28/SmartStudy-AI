import React from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { DocumentResponse, DocumentStatus } from '@smartstudy/shared';
import { AppIcon } from '../../../shared/components';
import { useTheme, type ThemeColors } from '../../../shared/theme';

export interface DocumentCardProps {
  document: DocumentResponse;
  onPress?: () => void;
  onFlashcardsPress?: () => void;
  onQuizPress?: () => void;
  onChatPress?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 10);
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStatusBadgeConfig(
  status: DocumentStatus,
  colors: ThemeColors,
): {
  label: string;
  bg: string;
  text: string;
  showSpinner?: boolean;
} {
  switch (status) {
    case 'UPLOADED':
      return {
        label: 'Uploaded',
        bg: colors.warningSoft,
        text: colors.warning,
        showSpinner: true,
      };
    case 'PROCESSING':
      return {
        label: 'Processing...',
        bg: colors.warningSoft,
        text: colors.warning,
        showSpinner: true,
      };
    case 'READY':
      return {
        label: 'Ready',
        bg: colors.successSoft,
        text: colors.success,
      };
    case 'FAILED':
      return {
        label: 'Failed',
        bg: colors.dangerSoft,
        text: colors.danger,
      };
  }
}

export function DocumentCard({
  document,
  onPress,
  onFlashcardsPress,
  onQuizPress,
  onChatPress,
  onDelete,
  isDeleting = false,
}: DocumentCardProps) {
  const { theme } = useTheme();
  const { colors, radii, shadows, spacing } = theme;
  const badge = getStatusBadgeConfig(document.status, colors);
  const isPdf = document.mimeType === 'application/pdf';

  const handleDeletePress = () => {
    if (!onDelete) return;

    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${document.title}"? All extracted chunks and generated content will be permanently removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: onDelete,
        },
      ],
    );
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        shadows.sm,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
          padding: spacing.lg,
          marginBottom: spacing.md,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
      disabled={!onPress}
      testID={`document-card-${document.id}`}
    >
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radii.md,
              marginRight: spacing.md,
            },
          ]}
        >
          <Text style={[styles.fileTypeLabel, { color: colors.primary }]}>
            {isPdf ? 'PDF' : 'TXT'}
          </Text>
        </View>

        <View style={styles.titleContainer}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {document.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {formatBytes(document.sizeBytes)}
            </Text>
            {document.pageCount ? (
              <>
                <Text style={[styles.metaDot, { color: colors.textMuted }]}>
                  •
                </Text>
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {document.pageCount} page{document.pageCount > 1 ? 's' : ''}
                </Text>
              </>
            ) : null}
            <Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text>
            <Text style={[styles.metaText, { color: colors.textMuted }]}>
              {formatShortDate(document.createdAt)}
            </Text>
          </View>
        </View>

        {Boolean(onDelete) && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDeletePress}
            disabled={isDeleting}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${document.title}`}
            testID={`delete-document-${document.id}`}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <AppIcon name="trash" size={16} color={colors.danger} />
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Status & Error / Quick Action Row */}
      <View style={[styles.footerRow, { marginTop: spacing.md }]}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: badge.bg,
              borderRadius: radii.full,
              paddingHorizontal: spacing.sm + 2,
            },
          ]}
        >
          {badge.showSpinner ? (
            <ActivityIndicator
              size="small"
              color={badge.text}
              style={styles.badgeSpinner}
            />
          ) : null}
          <Text style={[styles.badgeText, { color: badge.text }]}>
            {badge.label}
          </Text>
        </View>

        {document.status === 'FAILED' && document.errorMessage ? (
          <Text
            style={[styles.errorText, { color: colors.danger }]}
            numberOfLines={1}
          >
            {document.errorMessage}
          </Text>
        ) : null}

        {document.status === 'READY' && (
          <View style={styles.actionsContainer}>
            {Boolean(onFlashcardsPress) && (
              <TouchableOpacity
                style={[
                  styles.actionChip,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.border,
                    borderRadius: radii.sm,
                  },
                ]}
                onPress={(e) => {
                  e.stopPropagation();
                  onFlashcardsPress?.();
                }}
                accessibilityRole="button"
                accessibilityLabel={`Open flashcards for ${document.title}`}
                testID={`flashcards-button-${document.id}`}
              >
                <Text style={[styles.actionChipText, { color: colors.primary }]}>
                  Flashcards
                </Text>
              </TouchableOpacity>
            )}

            {Boolean(onQuizPress) && (
              <TouchableOpacity
                style={[
                  styles.actionChip,
                  {
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.border,
                    borderRadius: radii.sm,
                  },
                ]}
                onPress={(e) => {
                  e.stopPropagation();
                  onQuizPress?.();
                }}
                accessibilityRole="button"
                accessibilityLabel={`Open quiz for ${document.title}`}
                testID={`quiz-button-${document.id}`}
              >
                <Text style={[styles.actionChipText, { color: colors.warning }]}>
                  Quiz
                </Text>
              </TouchableOpacity>
            )}

            {Boolean(onChatPress) && (
              <TouchableOpacity
                style={[
                  styles.actionChip,
                  {
                    backgroundColor: colors.successSoft,
                    borderColor: colors.border,
                    borderRadius: radii.sm,
                  },
                ]}
                onPress={(e) => {
                  e.stopPropagation();
                  onChatPress?.();
                }}
                accessibilityRole="button"
                accessibilityLabel={`Open chat for ${document.title}`}
                testID={`chat-button-${document.id}`}
              >
                <Text style={[styles.actionChipText, { color: colors.success }]}>
                  Chat
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileTypeLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 12,
  },
  metaDot: {
    marginHorizontal: 6,
    fontSize: 12,
  },
  deleteButton: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  badgeSpinner: {
    marginRight: 4,
    transform: [{ scale: 0.75 }],
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsContainer: {
    marginLeft: 'auto',
    flexDirection: 'row',
    gap: 6,
  },
  actionChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    marginLeft: 8,
  },
});
