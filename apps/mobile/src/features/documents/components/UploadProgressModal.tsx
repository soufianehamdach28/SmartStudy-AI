import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../../../shared/theme';

export interface UploadProgressModalProps {
  visible: boolean;
  fileName: string;
  progressPercent: number;
}

export function UploadProgressModal({
  visible,
  fileName,
  progressPercent,
}: UploadProgressModalProps) {
  const { theme } = useTheme();
  const { colors, radii, shadows, spacing } = theme;

  const clampedPercent = Math.min(Math.max(progressPercent, 0), 100);
  const isServerHandoff = clampedPercent >= 100;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      testID="upload-progress-modal"
    >
      <View
        style={[
          styles.overlay,
          { backgroundColor: colors.overlay, padding: spacing.xxl },
        ]}
      >
        <View
          style={[
            styles.card,
            shadows.md,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.xl,
              padding: spacing.xxl,
            },
          ]}
        >
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.spinner}
          />
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isServerHandoff
              ? 'Queued for server processing...'
              : 'Uploading document...'}
          </Text>
          <Text
            style={[styles.fileName, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {fileName}
          </Text>

          <View
            style={[
              styles.progressBarBackground,
              { backgroundColor: colors.surfaceSecondary },
            ]}
          >
            <View
              style={[
                styles.progressBarFill,
                {
                  backgroundColor: colors.primary,
                  width: `${clampedPercent}%`,
                },
              ]}
              testID="progress-bar-fill"
            />
          </View>

          <Text style={[styles.percentText, { color: colors.primary }]}>
            {clampedPercent}%
          </Text>
          <Text style={[styles.helperText, { color: colors.textMuted }]}>
            {isServerHandoff
              ? 'Upload complete. Extracting and indexing pages in the background.'
              : 'Accepted: PDF or TXT up to 10 MB'}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    borderWidth: 1,
  },
  spinner: {
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  fileName: {
    fontSize: 13,
    marginBottom: 20,
    textAlign: 'center',
  },
  progressBarBackground: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentText: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  helperText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});
