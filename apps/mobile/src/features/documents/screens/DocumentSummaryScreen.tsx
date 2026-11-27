import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Clipboard,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../../app/navigation/types';
import {
  AppCard,
  AppHeader,
  EmptyView,
  ErrorView,
  LoadingView,
  MarkdownView,
  OfflineView,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useTheme } from '../../../shared/theme';
import { parseDocumentErrorMessage } from '../api/documents.api';
import {
  useDocumentSummary,
  useRegenerateDocumentSummary,
} from '../hooks/useDocumentSummary';

type Props = NativeStackScreenProps<AppStackParamList, 'DocumentSummary'>;

export function DocumentSummaryScreen({ route, navigation }: Props) {
  const { documentId, documentTitle } = route.params;

  const { data, isLoading, isError, error, refetch, isRefetching } =
    useDocumentSummary(documentId);
  const regenerateMutation = useRegenerateDocumentSummary(documentId);
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;

  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    if (!data?.summary) return;
    try {
      Clipboard.setString(data.summary);
      setCopied(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      Alert.alert('Copy failed', 'Unable to copy summary to clipboard.');
    }
  };

  const handleRegenerate = async () => {
    if (isOffline) {
      Alert.alert('Offline', 'Cannot regenerate summary while offline.');
      return;
    }

    try {
      await regenerateMutation.mutateAsync();
    } catch (err) {
      Alert.alert('Regeneration Failed', parseDocumentErrorMessage(err));
    }
  };

  const isWorking = isLoading || isRefetching || regenerateMutation.isPending;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
      testID="document-summary-screen"
    >
      {/* Top App Bar */}
      <AppHeader
        title={documentTitle}
        subtitle="Course Summary"
        onBack={() => navigation.goBack()}
        rightActions={
          data?.summary ? (
            <TouchableOpacity
              onPress={handleCopy}
              style={[
                styles.actionPill,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.full,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Copy summary to clipboard"
            >
              <Text style={[styles.actionPillText, { color: colors.primary }]}>
                {copied ? '✓ Copied' : 'Copy'}
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
        testID="summary-header"
      />

      {/* Mandatory AI Disclaimer Notice (Security Rule #12) */}
      <View
        style={[
          styles.disclaimerBanner,
          {
            backgroundColor: colors.warningSoft,
            borderColor: colors.warning,
            borderRadius: radii.md,
          },
        ]}
        testID="ai-disclaimer-banner"
      >
        <Text style={styles.disclaimerIcon}>⚠️</Text>
        <Text style={[styles.disclaimerText, { color: colors.warning }]}>
          <Text style={styles.disclaimerBold}>AI answers may be incorrect.</Text>{' '}
          Please verify key facts and formulas with your original document.
        </Text>
      </View>

      {/* Screen States */}
      {isWorking && !data ? (
        <LoadingView message="Generating summary with AI..." />
      ) : isError ? (
        isOffline ? (
          <OfflineView
            title="Summary Offline"
            message="Cannot load summary while offline. Please check your connection."
            onRetry={refetch}
          />
        ) : (
          <ErrorView
            message={parseDocumentErrorMessage(error)}
            onRetry={refetch}
          />
        )
      ) : !data?.summary ? (
        <EmptyView
          title="No summary available"
          description="This document does not have a generated summary yet."
        />
      ) : (
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={[
            styles.scrollContent,
            { padding: spacing.lg },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <AppCard variant="elevated" testID="summary-reading-card">
            {data.cached && (
              <View
                style={[
                  styles.cachedBadge,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderRadius: radii.full,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.cachedBadgeText,
                    { color: colors.textSecondary },
                  ]}
                >
                  ⚡ Loaded from cache
                </Text>
              </View>
            )}

            <MarkdownView content={data.summary} />
          </AppCard>

          <View style={styles.footerActions}>
            <TouchableOpacity
              style={[
                styles.regenerateButton,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  borderRadius: radii.md,
                },
              ]}
              onPress={handleRegenerate}
              disabled={isWorking}
              accessibilityRole="button"
              accessibilityLabel="Regenerate summary"
            >
              <Text
                style={[styles.regenerateButtonText, { color: colors.primary }]}
              >
                {regenerateMutation.isPending
                  ? 'Regenerating...'
                  : '↻ Regenerate Summary'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  actionPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 32,
    justifyContent: 'center',
  },
  actionPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  disclaimerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 12,
  },
  disclaimerIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  disclaimerBold: {
    fontWeight: '700',
  },
  cachedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  cachedBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  footerActions: {
    marginTop: 24,
    alignItems: 'center',
  },
  regenerateButton: {
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  regenerateButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
