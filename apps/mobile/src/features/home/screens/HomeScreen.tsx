import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { DocumentResponse } from '@smartstudy/shared';
import { useTabNavigation } from '../../../app/navigation/TabNavigationContext';
import type { AppNavigationProp } from '../../../app/navigation/types';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppIcon,
  AppIconButton,
  AppText,
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineView,
  type AppBadgeTone,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useTheme } from '../../../shared/theme';
import { useAuthStore } from '../../auth/store/auth.store';
import { parseDocumentErrorMessage } from '../../documents/api/documents.api';
import { useDocuments } from '../../documents/hooks/useDocuments';
import { useUsage } from '../../profile/hooks/useUsage';

function getDisplayName(email?: string): string {
  if (!email) {
    return 'Student';
  }
  const localPart = email.split('@')[0]?.trim();
  if (!localPart) {
    return 'Student';
  }
  return localPart.charAt(0).toUpperCase() + localPart.slice(1);
}

function getStatusBadge(status: DocumentResponse['status']): {
  label: string;
  tone: AppBadgeTone;
} {
  switch (status) {
    case 'READY':
      return { label: 'Ready', tone: 'success' };
    case 'PROCESSING':
      return { label: 'Processing', tone: 'warning' };
    case 'UPLOADED':
      return { label: 'Queued', tone: 'warning' };
    case 'FAILED':
    default:
      return { label: 'Failed', tone: 'danger' };
  }
}

export function HomeScreen() {
  const navigation = useNavigation<AppNavigationProp>();
  const { navigateToTab } = useTabNavigation();
  const user = useAuthStore((state) => state.user);
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;

  const {
    data: documentsData,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useDocuments({ page: 1, limit: 10 });
  const { data: usageData, refetch: refetchUsage } = useUsage();

  const displayName = getDisplayName(user?.email);
  const documents = documentsData?.items ?? [];
  const latestReadyDoc = documents.find((doc) => doc.status === 'READY');

  const handleRefresh = () => {
    refetch();
    refetchUsage();
  };

  const renderContent = () => {
    if (isLoading && !documentsData) {
      return <LoadingView message="Loading your study dashboard..." />;
    }

    if (isError && !documentsData) {
      if (isOffline) {
        return (
          <OfflineView
            title="Dashboard Offline"
            message="Connect to the internet to load your study dashboard."
            onRetry={handleRefresh}
          />
        );
      }
      return (
        <ErrorView
          message={parseDocumentErrorMessage(error)}
          onRetry={handleRefresh}
        />
      );
    }

    if (documents.length === 0) {
      return (
        <EmptyView
          icon="tutor"
          title="Start your first study session"
          description="Import a PDF or TXT course document in your Library to unlock AI summaries, flashcards, quizzes, and cited tutor chat."
          actionLabel="Go to Library"
          onAction={() => navigateToTab('Library')}
        />
      );
    }

    const dailyProgressRatio =
      usageData && usageData.dailyLimit > 0
        ? Math.min(1, usageData.dailyUsed / usageData.dailyLimit)
        : 0;
    const dailyProgressWidth = `${Math.round(dailyProgressRatio * 100)}%` as const;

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
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Featured Continue Learning Card */}
        {latestReadyDoc ? (
          <AppCard variant="elevated" testID="home-continue-card">
            <AppBadge
              label="Continue Learning"
              tone="primary"
              icon="sparkles"
              style={styles.continueBadge}
            />
            <AppText
              variant="sectionTitle"
              numberOfLines={2}
              style={styles.continueTitle}
            >
              {latestReadyDoc.title}
            </AppText>
            <AppText
              variant="supporting"
              color={colors.textSecondary}
              style={styles.continueMeta}
            >
              {`${latestReadyDoc.pageCount ?? 1} ${
                latestReadyDoc.pageCount === 1 ? 'page' : 'pages'
              } • Ready to study`}
            </AppText>

            <View style={[styles.studyGrid, { gap: spacing.sm }]}>
              <AppButton
                label="Summary"
                leftIcon="summary"
                variant="secondary"
                size="sm"
                onPress={() =>
                  navigation.navigate('DocumentSummary', {
                    documentId: latestReadyDoc.id,
                    documentTitle: latestReadyDoc.title,
                  })
                }
                style={styles.studyButton}
                testID="home-continue-summary"
              />
              <AppButton
                label="Flashcards"
                leftIcon="flashcards"
                variant="secondary"
                size="sm"
                onPress={() =>
                  navigation.navigate('Flashcards', {
                    documentId: latestReadyDoc.id,
                    documentTitle: latestReadyDoc.title,
                  })
                }
                style={styles.studyButton}
                testID="home-continue-flashcards"
              />
              <AppButton
                label="Quiz"
                leftIcon="quiz"
                variant="secondary"
                size="sm"
                onPress={() =>
                  navigation.navigate('Quiz', {
                    documentId: latestReadyDoc.id,
                    documentTitle: latestReadyDoc.title,
                  })
                }
                style={styles.studyButton}
                testID="home-continue-quiz"
              />
              <AppButton
                label="AI Tutor"
                leftIcon="chat"
                variant="primary"
                size="sm"
                onPress={() =>
                  navigation.navigate('Chat', {
                    documentId: latestReadyDoc.id,
                    documentTitle: latestReadyDoc.title,
                  })
                }
                style={styles.studyButton}
                testID="home-continue-chat"
              />
            </View>
          </AppCard>
        ) : (
          <AppCard variant="outlined" testID="home-continue-card">
            <AppText variant="cardTitle" style={styles.pendingTitle}>
              Documents in progress
            </AppText>
            <AppText
              variant="supporting"
              color={colors.textSecondary}
              style={styles.pendingBody}
            >
              Your uploaded documents are still processing or need attention in
              your Library before AI study tools are ready.
            </AppText>
            <AppButton
              label="View in Library"
              variant="outline"
              size="sm"
              onPress={() => navigateToTab('Library')}
            />
          </AppCard>
        )}

        {/* Quick Access Tiles */}
        <View style={[styles.quickRow, { gap: spacing.md }]}>
          <AppCard
            variant="outlined"
            onPress={() => navigateToTab('Library')}
            style={styles.quickCard}
            accessibilityLabel="Open Library tab"
            testID="home-quick-library"
          >
            <View
              style={[
                styles.quickIconBox,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.md,
                },
              ]}
            >
              <AppIcon name="library" size={18} color={colors.primary} />
            </View>
            <AppText variant="cardTitle" style={styles.quickTitle}>
              Library
            </AppText>
            <AppText variant="supporting" color={colors.textSecondary}>
              {`${documentsData?.total ?? documents.length} ${
                (documentsData?.total ?? documents.length) === 1
                  ? 'course'
                  : 'courses'
              }`}
            </AppText>
          </AppCard>

          <AppCard
            variant="outlined"
            onPress={() => navigateToTab('AiTutor')}
            style={styles.quickCard}
            accessibilityLabel="Open AI Tutor tab"
            testID="home-quick-tutor"
          >
            <View
              style={[
                styles.quickIconBox,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.md,
                },
              ]}
            >
              <AppIcon name="tutor" size={18} color={colors.primary} />
            </View>
            <AppText variant="cardTitle" style={styles.quickTitle}>
              AI Tutor
            </AppText>
            <AppText variant="supporting" color={colors.textSecondary}>
              Cited Q&A chat
            </AppText>
          </AppCard>
        </View>

        {/* Recent Documents */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <AppText variant="sectionTitle">Recent Documents</AppText>
            <AppButton
              label="See all"
              variant="ghost"
              size="sm"
              onPress={() => navigateToTab('Library')}
              testID="home-see-all-documents"
            />
          </View>

          <View style={{ gap: spacing.sm }}>
            {documents.slice(0, 3).map((doc) => {
              const badge = getStatusBadge(doc.status);
              return (
                <AppCard
                  key={doc.id}
                  variant="outlined"
                  padding="md"
                  onPress={() => {
                    navigation.navigate('DocumentDetail', {
                      documentId: doc.id,
                      documentTitle: doc.title,
                    });
                  }}
                  testID={`home-recent-doc-${doc.id}`}
                >
                  <View style={styles.recentRow}>
                    <View
                      style={[
                        styles.docIconBox,
                        {
                          backgroundColor: colors.primarySoft,
                          borderRadius: radii.sm,
                        },
                      ]}
                    >
                      <AppIcon name="document" size={18} color={colors.primary} />
                    </View>
                    <View style={styles.recentInfo}>
                      <AppText variant="bodyMedium" numberOfLines={1}>
                        {doc.title}
                      </AppText>
                      <AppText
                        variant="supporting"
                        color={colors.textMuted}
                      >
                        {doc.pageCount
                          ? `${doc.pageCount} pages`
                          : doc.mimeType}
                      </AppText>
                    </View>
                    <AppBadge label={badge.label} tone={badge.tone} />
                  </View>
                </AppCard>
              );
            })}
          </View>
        </View>

        {/* AI Quota Card */}
        {usageData ? (
          <AppCard variant="subtle" testID="home-quota-card">
            <View style={styles.quotaHeader}>
              <View style={styles.quotaTitleRow}>
                <AppIcon name="sparkles" size={16} color={colors.primary} />
                <AppText variant="cardTitle" style={styles.quotaTitle}>
                  AI Study Quota
                </AppText>
              </View>
              <AppBadge
                label={`${usageData.dailyRemaining} / ${usageData.dailyLimit} left today`}
                tone="primary"
              />
            </View>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.primary,
                    width: dailyProgressWidth,
                  },
                ]}
              />
            </View>
            <AppText
              variant="supporting"
              color={colors.textSecondary}
              style={styles.quotaFooter}
            >
              {`${usageData.monthlyUsed} of ${usageData.monthlyLimit} monthly AI requests used`}
            </AppText>
          </AppCard>
        ) : null}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
      testID="home-screen"
    >
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={styles.greetingBlock}>
          <AppText variant="screenTitle" numberOfLines={1}>
            {`Hello, ${displayName}`}
          </AppText>
          <AppText variant="supporting" color={colors.textSecondary}>
            Ready to continue studying?
          </AppText>
        </View>
        <AppIconButton
          icon="profile"
          variant="primarySoft"
          accessibilityLabel="Open profile"
          onPress={() => navigateToTab('Profile')}
          testID="home-profile-button"
        />
      </View>

      <View style={styles.body}>{renderContent()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  greetingBlock: {
    flex: 1,
    marginRight: 12,
  },
  body: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  continueBadge: {
    marginBottom: 10,
  },
  continueTitle: {
    marginBottom: 4,
  },
  continueMeta: {
    marginBottom: 16,
  },
  studyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  studyButton: {
    width: '48%',
    flexGrow: 1,
  },
  pendingTitle: {
    marginBottom: 4,
  },
  pendingBody: {
    marginBottom: 14,
  },
  quickRow: {
    flexDirection: 'row',
  },
  quickCard: {
    flex: 1,
  },
  quickIconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  quickTitle: {
    marginBottom: 2,
  },
  sectionBlock: {
    width: '100%',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  docIconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  recentInfo: {
    flex: 1,
    marginRight: 8,
  },
  quotaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  quotaTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quotaTitle: {
    marginLeft: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    width: '100%',
  },
  progressFill: {
    height: 8,
    borderRadius: 4,
  },
  quotaFooter: {
    marginTop: 8,
  },
});
