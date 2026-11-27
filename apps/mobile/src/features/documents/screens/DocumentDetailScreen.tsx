import React from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DocumentStatus } from '@smartstudy/shared';
import type { AppStackParamList } from '../../../app/navigation/types';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppIcon,
  AppIconButton,
  AppText,
  ErrorView,
  LoadingView,
  OfflineView,
  type AppBadgeTone,
  type AppIconName,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useTheme } from '../../../shared/theme';
import { parseDocumentErrorMessage } from '../api/documents.api';
import { useDeleteDocument, useDocument } from '../hooks/useDocuments';

export type DocumentDetailScreenProps = NativeStackScreenProps<
  AppStackParamList,
  'DocumentDetail'
>;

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

function getStatusBadge(status: DocumentStatus): {
  label: string;
  tone: AppBadgeTone;
} {
  switch (status) {
    case 'READY':
      return { label: 'Ready', tone: 'success' };
    case 'PROCESSING':
      return { label: 'Processing...', tone: 'warning' };
    case 'UPLOADED':
      return { label: 'Uploaded', tone: 'warning' };
    case 'FAILED':
    default:
      return { label: 'Failed', tone: 'danger' };
  }
}

interface StudyActionItem {
  testID: string;
  icon: AppIconName;
  title: string;
  subtitle: string;
  onPress: () => void;
}

export function DocumentDetailScreen({
  route,
  navigation,
}: DocumentDetailScreenProps) {
  const { documentId, documentTitle } = route.params;
  const {
    data: document,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useDocument(documentId);
  const deleteMutation = useDeleteDocument();
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;

  const executeDelete = async () => {
    try {
      await deleteMutation.mutateAsync(documentId);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Delete Failed', parseDocumentErrorMessage(err));
    }
  };

  const handleConfirmDelete = () => {
    const title = document?.title ?? documentTitle;
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${title}"? All extracted chunks and generated content will be permanently removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: executeDelete,
        },
      ],
    );
  };

  const renderContent = () => {
    if (isLoading && !document) {
      return <LoadingView message="Loading document details..." />;
    }

    if (isError && !document) {
      if (isOffline) {
        return (
          <OfflineView
            title="Document Offline"
            message="Connect to the internet to load this document."
            onRetry={() => refetch()}
          />
        );
      }
      return (
        <ErrorView
          message={parseDocumentErrorMessage(error)}
          onRetry={() => refetch()}
        />
      );
    }

    if (!document) {
      return <LoadingView message="Loading document details..." />;
    }

    const isPdf = document.mimeType === 'application/pdf';
    const statusBadge = getStatusBadge(document.status);

    const studyActions: StudyActionItem[] = [
      {
        testID: 'hub-action-summary',
        icon: 'summary',
        title: 'Course Summary',
        subtitle: document.summary
          ? 'Saved summary available'
          : 'Generate structured overview & key takeaways',
        onPress: () =>
          navigation.navigate('DocumentSummary', {
            documentId: document.id,
            documentTitle: document.title,
          }),
      },
      {
        testID: 'hub-action-flashcards',
        icon: 'flashcards',
        title: 'Flashcards',
        subtitle: 'Active recall cards with flip review',
        onPress: () =>
          navigation.navigate('Flashcards', {
            documentId: document.id,
            documentTitle: document.title,
          }),
      },
      {
        testID: 'hub-action-quiz',
        icon: 'quiz',
        title: 'Practice Quiz',
        subtitle: 'Multiple-choice questions with explanations',
        onPress: () =>
          navigation.navigate('Quiz', {
            documentId: document.id,
            documentTitle: document.title,
          }),
      },
      {
        testID: 'hub-action-chat',
        icon: 'chat',
        title: 'AI Tutor Chat',
        subtitle: 'Ask questions answered with page citations',
        onPress: () =>
          navigation.navigate('Chat', {
            documentId: document.id,
            documentTitle: document.title,
          }),
      },
    ];

    return (
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { padding: spacing.lg, gap: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <AppCard variant="elevated" testID="hub-metadata-card">
          <View style={[styles.badgesRow, { gap: spacing.sm }]}>
            <AppBadge
              label={isPdf ? 'PDF Document' : 'TXT Document'}
              tone="primary"
              icon="document"
            />
            <AppBadge label={statusBadge.label} tone={statusBadge.tone} />
          </View>

          <AppText variant="sectionTitle" style={styles.docTitle}>
            {document.title}
          </AppText>

          <View style={styles.metaRow}>
            <AppText variant="supporting" color={colors.textSecondary}>
              {formatBytes(document.sizeBytes)}
            </AppText>
            <AppText
              variant="supporting"
              color={colors.textMuted}
              style={styles.metaDot}
            >
              •
            </AppText>
            <AppText variant="supporting" color={colors.textSecondary}>
              {document.pageCount
                ? `${document.pageCount} ${
                    document.pageCount === 1 ? 'page' : 'pages'
                  }`
                : 'Pages pending'}
            </AppText>
            <AppText
              variant="supporting"
              color={colors.textMuted}
              style={styles.metaDot}
            >
              •
            </AppText>
            <AppText variant="supporting" color={colors.textMuted}>
              {formatShortDate(document.createdAt)}
            </AppText>
          </View>
        </AppCard>

        {document.status === 'READY' ? (
          <View style={styles.toolsSection}>
            <AppText variant="sectionTitle" style={styles.toolsHeading}>
              AI Study Tools
            </AppText>
            <AppText
              variant="supporting"
              color={colors.textSecondary}
              style={styles.toolsSubheading}
            >
              Choose a study mode for this course
            </AppText>

            <View style={{ gap: spacing.sm }}>
              {studyActions.map((item) => (
                <AppCard
                  key={item.testID}
                  variant="outlined"
                  onPress={item.onPress}
                  testID={item.testID}
                >
                  <View style={styles.actionRow}>
                    <View
                      style={[
                        styles.actionIconBox,
                        {
                          backgroundColor: colors.primarySoft,
                          borderRadius: radii.md,
                        },
                      ]}
                    >
                      <AppIcon name={item.icon} size={20} color={colors.primary} />
                    </View>
                    <View style={styles.actionTextBlock}>
                      <AppText variant="cardTitle">{item.title}</AppText>
                      <AppText
                        variant="supporting"
                        color={colors.textSecondary}
                      >
                        {item.subtitle}
                      </AppText>
                    </View>
                    <AppIcon
                      name="chevronRight"
                      size={20}
                      color={colors.textMuted}
                    />
                  </View>
                </AppCard>
              ))}
            </View>
          </View>
        ) : document.status === 'FAILED' ? (
          <AppCard variant="outlined" testID="hub-failed-card">
            <AppBadge
              label="Processing Failed"
              tone="danger"
              icon="warning"
              style={styles.stateBadge}
            />
            <AppText variant="cardTitle" style={styles.stateTitle}>
              Unable to process this document
            </AppText>
            <AppText
              variant="body"
              color={colors.danger}
              style={styles.stateDescription}
            >
              {document.errorMessage ?? 'This document could not be processed.'}
            </AppText>
            <AppButton
              label="Delete document"
              variant="danger"
              size="sm"
              onPress={handleConfirmDelete}
              testID="hub-failed-delete-button"
            />
          </AppCard>
        ) : (
          <AppCard variant="outlined" testID="hub-processing-card">
            <View style={styles.processingContent}>
              <ActivityIndicator
                size="large"
                color={colors.primary}
                style={styles.processingSpinner}
              />
              <AppText
                variant="cardTitle"
                align="center"
                style={styles.stateTitle}
              >
                Extracting & indexing pages...
              </AppText>
              <AppText
                variant="supporting"
                color={colors.textSecondary}
                align="center"
              >
                SmartStudy AI is splitting your document into searchable chunks.
                Study tools will unlock automatically as soon as processing
                finishes.
              </AppText>
            </View>
          </AppCard>
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
      testID="document-detail-screen"
    >
      <AppHeader
        title={document?.title ?? documentTitle}
        subtitle="Course Study Hub"
        onBack={() => navigation.goBack()}
        rightActions={
          <AppIconButton
            icon="trash"
            variant="dangerSoft"
            accessibilityLabel="Delete document"
            onPress={handleConfirmDelete}
            disabled={deleteMutation.isPending}
            testID="hub-delete-button"
          />
        }
        testID="document-hub-header"
      />
      <View style={styles.body}>{renderContent()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  docTitle: {
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaDot: {
    marginHorizontal: 6,
  },
  toolsSection: {
    width: '100%',
  },
  toolsHeading: {
    marginBottom: 2,
  },
  toolsSubheading: {
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  actionTextBlock: {
    flex: 1,
    marginRight: 8,
  },
  stateBadge: {
    marginBottom: 12,
  },
  stateTitle: {
    marginBottom: 6,
  },
  stateDescription: {
    marginBottom: 16,
  },
  processingContent: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  processingSpinner: {
    marginBottom: 14,
  },
});
