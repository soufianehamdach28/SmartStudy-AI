import React, { useEffect, useRef, useState } from 'react';
import {
  Clipboard,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import type { Citation } from '@smartstudy/shared';
import { useTheme } from '../../../shared/theme';

export interface SourceExcerptModalProps {
  visible: boolean;
  citation: Citation | null;
  documentTitle?: string;
  onClose: () => void;
}

export function SourceExcerptModal({
  visible,
  citation,
  documentTitle = 'Course Document',
  onClose,
}: SourceExcerptModalProps) {
  const { theme } = useTheme();
  const { colors, radii, shadows } = theme;
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  if (!citation) {
    return null;
  }

  const copyBtnBg = copied ? colors.successSoft : colors.surfaceSecondary;
  const copyBtnBorder = copied ? colors.success : colors.border;
  const copyBtnTextColor = copied ? colors.success : colors.textPrimary;

  const handleCopy = () => {
    Clipboard.setString(citation.excerpt);
    setCopied(true);
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }
    copyTimeoutRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      testID="source-excerpt-modal"
    >
      <TouchableWithoutFeedback onPress={onClose} testID="modal-backdrop">
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.card,
                shadows.md,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  borderRadius: radii.xl,
                },
              ]}
              testID="source-excerpt-card"
            >
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerTitleGroup}>
                  <Text
                    style={[
                      styles.documentTitle,
                      { color: colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {documentTitle}
                  </Text>
                  <View
                    style={[
                      styles.pageBadge,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.pageBadgeText, { color: colors.primary }]}
                    >
                      {`📄 Page ${citation.page}`}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.closeButton,
                    { backgroundColor: colors.surfaceSecondary },
                  ]}
                  onPress={onClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close source excerpt"
                  testID="close-modal-button"
                >
                  <Text
                    style={[
                      styles.closeButtonText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Subtitle Label */}
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                Source Excerpt
              </Text>

              {/* Excerpt Content Box */}
              <View
                style={[
                  styles.excerptBox,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                    borderLeftColor: colors.primary,
                    borderRadius: radii.md,
                  },
                ]}
              >
                <Text
                  style={[styles.excerptText, { color: colors.textPrimary }]}
                  testID="source-excerpt-text"
                >
                  "{citation.excerpt}"
                </Text>
              </View>

              {/* Verified Notice */}
              <View
                style={[
                  styles.noticeRow,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderRadius: radii.sm,
                  },
                ]}
              >
                <Text style={styles.noticeIcon}>ℹ️</Text>
                <Text
                  style={[styles.noticeText, { color: colors.textSecondary }]}
                >
                  {`This excerpt was extracted directly from page ${citation.page} of your course material.`}
                </Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[
                    styles.copyButton,
                    {
                      backgroundColor: copyBtnBg,
                      borderColor: copyBtnBorder,
                      borderRadius: radii.md,
                    },
                  ]}
                  onPress={handleCopy}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Copy excerpt to clipboard"
                  testID="copy-excerpt-button"
                >
                  <Text
                    style={[styles.copyButtonText, { color: copyBtnTextColor }]}
                  >
                    {copied ? '✓ Copied' : '📋 Copy Excerpt'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.doneButton,
                    {
                      backgroundColor: colors.primary,
                      borderRadius: radii.md,
                    },
                  ]}
                  onPress={onClose}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss modal"
                  testID="done-modal-button"
                >
                  <Text
                    style={[
                      styles.doneButtonText,
                      { color: colors.textOnPrimary },
                    ]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 20,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerTitleGroup: {
    flex: 1,
    marginRight: 12,
  },
  documentTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  pageBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pageBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
    borderRadius: 16,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  excerptBox: {
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 14,
    marginBottom: 12,
  },
  excerptText: {
    fontSize: 15,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 16,
  },
  noticeIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  noticeText: {
    fontSize: 11,
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  copyButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 11,
    borderWidth: 1,
  },
  copyButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  doneButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 11,
  },
  doneButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
