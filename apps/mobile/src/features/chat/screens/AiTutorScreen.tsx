import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { Conversation } from '@smartstudy/shared';
import { useTabNavigation } from '../../../app/navigation/TabNavigationContext';
import type { AppNavigationProp } from '../../../app/navigation/types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppIcon,
  AppModal,
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineView,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import { useTheme } from '../../../shared/theme';
import { useDocuments } from '../../documents/hooks/useDocuments';
import { parseChatErrorMessage } from '../api/chat.api';
import { useConversations, useDeleteConversation } from '../hooks/useChat';

function formatDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function AiTutorScreen() {
  const navigation = useNavigation<AppNavigationProp>();
  const { navigateToTab } = useTabNavigation();
  const { theme } = useTheme();
  const { colors, radii, shadows, spacing } = theme;
  const { isOffline } = useNetworkStatus();

  const [filterFavorites, setFilterFavorites] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);

  const {
    data: convsData,
    isLoading: convsLoading,
    isError: convsError,
    error: convError,
    refetch: refetchConvs,
    isRefetching: convsRefetching,
  } = useConversations();

  const {
    data: docsData,
    isLoading: docsLoading,
    refetch: refetchDocs,
    isRefetching: docsRefetching,
  } = useDocuments({ page: 1, limit: 50 });

  const deleteMutation = useDeleteConversation();
  const isFavorite = useFavoritesStore((state) => state.isFavorite);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  const allConversations = useMemo(
    () => convsData?.items ?? [],
    [convsData],
  );
  const allDocs = useMemo(() => docsData?.items ?? [], [docsData]);
  const readyDocs = useMemo(
    () => allDocs.filter((d) => d.status === 'READY'),
    [allDocs],
  );

  const docMap = useMemo(
    () => new Map(allDocs.map((d) => [d.id, d])),
    [allDocs],
  );

  const starredConversations = useMemo(
    () =>
      allConversations.filter((c) => isFavorite('CONVERSATION', c.id)),
    [allConversations, isFavorite],
  );

  const displayedConversations = filterFavorites
    ? starredConversations
    : allConversations;

  const handleDelete = (conv: Conversation) => {
    Alert.alert(
      'Delete Conversation',
      `Are you sure you want to delete "${conv.title}"? All messages will be permanently lost.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMutation.mutateAsync(conv.id);
            } catch {
              Alert.alert('Error', 'Unable to delete conversation.');
            }
          },
        },
      ],
    );
  };

  const handleRefresh = () => {
    refetchConvs();
    refetchDocs();
  };

  const isWorking = convsLoading || docsLoading;
  const isRefreshing = convsRefetching || docsRefetching;

  const renderContent = () => {
    if (isWorking && !convsData) {
      return <LoadingView message="Loading AI Tutor..." />;
    }

    if (convsError) {
      if (isOffline) {
        return (
          <OfflineView
            title="AI Tutor Offline"
            message="Cannot load conversations while offline. Please check your connection."
            onRetry={handleRefresh}
          />
        );
      }
      return (
        <ErrorView
          message={parseChatErrorMessage(convError)}
          onRetry={handleRefresh}
        />
      );
    }

    if (allConversations.length === 0) {
      return (
        <EmptyView
          icon="tutor"
          title="Start an AI Tutor Session"
          description="Select any ready course from your library to ask questions and get cited answers."
          actionLabel={readyDocs.length > 0 ? 'Start New Chat' : 'Browse Library'}
          onAction={() => {
            if (readyDocs.length > 0) {
              setPickerVisible(true);
            } else {
              navigateToTab('Library');
            }
          }}
        />
      );
    }

    if (filterFavorites && displayedConversations.length === 0) {
      return (
        <EmptyView
          title="No Starred Chats"
          description="You haven't starred any conversations yet. Star any chat to find it quickly here."
          actionLabel="Show All Chats"
          onAction={() => setFilterFavorites(false)}
        />
      );
    }

    return (
      <FlatList<Conversation>
        data={displayedConversations}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={[
          styles.listContent,
          { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
        ]}
        renderItem={({ item }) => {
          const linkedDoc = docMap.get(item.documentId);
          const docTitle = linkedDoc?.title ?? 'Course Document';
          const favorited = isFavorite('CONVERSATION', item.id);
          const starColor = favorited ? colors.warning : colors.textMuted;

          return (
            <AppCard
              variant="outlined"
              style={styles.convCard}
              onPress={() =>
                navigation.navigate('Chat', {
                  documentId: item.documentId,
                  documentTitle: docTitle,
                  conversationId: item.id,
                })
              }
              accessibilityLabel={`Open conversation: ${item.title}`}
              testID={`tutor-conversation-${item.id}`}
            >
              <View style={styles.cardContent}>
                <View style={styles.cardMain}>
                  <Text
                    style={[styles.convTitle, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <View
                    style={[
                      styles.docBadge,
                      {
                        backgroundColor: colors.primarySoft,
                        borderRadius: radii.sm,
                      },
                    ]}
                  >
                    <AppIcon name="document" size={12} color={colors.primary} />
                    <Text
                      style={[styles.docBadgeText, { color: colors.primary }]}
                      numberOfLines={1}
                    >
                      {docTitle}
                    </Text>
                  </View>
                  <Text style={[styles.convDate, { color: colors.textMuted }]}>
                    {formatDate(item.createdAt)}
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionIconButton}
                    onPress={() => toggleFavorite('CONVERSATION', item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      favorited ? 'Remove from favorites' : 'Add to favorites'
                    }
                    testID={`tutor-star-${item.id}`}
                  >
                    <AppIcon
                      name={favorited ? 'star' : 'starOutline'}
                      size={18}
                      color={starColor}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionIconButton}
                    onPress={() => handleDelete(item)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete conversation"
                    testID={`tutor-delete-${item.id}`}
                  >
                    <AppIcon name="trash" size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </AppCard>
          );
        }}
        testID="ai-tutor-conversations-list"
      />
    );
  };

  const allCount = allConversations.length;
  const starredCount = starredConversations.length;
  const allTabColor = !filterFavorites
    ? colors.textPrimary
    : colors.textSecondary;
  const starredTabColor = filterFavorites
    ? colors.textPrimary
    : colors.textSecondary;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
      testID="ai-tutor-screen"
    >
      <AppHeader
        title="AI Tutor"
        subtitle="Ask questions across your study materials"
        rightActions={
          <TouchableOpacity
            style={[
              styles.newChatButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radii.full,
              },
            ]}
            onPress={() => setPickerVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Start new chat"
            testID="ai-tutor-new-chat-button"
          >
            <Text
              style={[
                styles.newChatButtonText,
                { color: colors.textOnPrimary },
              ]}
            >
              + New Chat
            </Text>
          </TouchableOpacity>
        }
        testID="ai-tutor-header"
      />

      {/* Filter Segmented Control */}
      {allConversations.length > 0 && !convsError ? (
        <View
          style={[
            styles.filterBar,
            {
              backgroundColor: colors.surfaceSecondary,
              borderRadius: radii.md,
              marginHorizontal: spacing.lg,
              marginTop: spacing.sm,
              marginBottom: spacing.sm,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.filterTab,
              !filterFavorites && [
                shadows.sm,
                { backgroundColor: colors.surface },
              ],
            ]}
            onPress={() => setFilterFavorites(false)}
            accessibilityRole="button"
            accessibilityLabel="Show all conversations"
            testID="ai-tutor-filter-all"
          >
            <Text style={[styles.filterTabText, { color: allTabColor }]}>
              All ({allCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterTab,
              filterFavorites && [
                shadows.sm,
                { backgroundColor: colors.surface },
              ],
            ]}
            onPress={() => setFilterFavorites(true)}
            accessibilityRole="button"
            accessibilityLabel="Show starred conversations only"
            testID="ai-tutor-filter-starred"
          >
            <Text style={[styles.filterTabText, { color: starredTabColor }]}>
              ★ Starred ({starredCount})
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.content}>{renderContent()}</View>

      {/* Start New Chat Document Picker Sheet */}
      <AppModal
        visible={pickerVisible}
        variant="sheet"
        onClose={() => setPickerVisible(false)}
        title="Start New Chat"
        subtitle="Choose a ready document from your library"
        testID="new-chat-picker-modal"
      >
        {readyDocs.length === 0 ? (
          <View style={styles.pickerEmpty}>
            <Text
              style={[styles.pickerEmptyText, { color: colors.textSecondary }]}
            >
              No processed documents available yet.
            </Text>
            <AppButton
              label="Browse Library"
              onPress={() => {
                setPickerVisible(false);
                navigateToTab('Library');
              }}
              style={styles.pickerBrowseButton}
              testID="picker-browse-library-button"
            />
          </View>
        ) : (
          <ScrollView
            style={styles.pickerScroll}
            showsVerticalScrollIndicator={false}
          >
            {readyDocs.map((doc) => (
              <TouchableOpacity
                key={doc.id}
                style={[
                  styles.pickerDocItem,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                    borderRadius: radii.md,
                  },
                ]}
                onPress={() => {
                  setPickerVisible(false);
                  navigation.navigate('Chat', {
                    documentId: doc.id,
                    documentTitle: doc.title,
                  });
                }}
                accessibilityRole="button"
                accessibilityLabel={`Start chat with ${doc.title}`}
                testID={`picker-doc-${doc.id}`}
              >
                <Text
                  style={[styles.pickerDocTitle, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  📄 {doc.title}
                </Text>
                <Text
                  style={[styles.pickerDocMeta, { color: colors.textMuted }]}
                >
                  {doc.pageCount ? `${doc.pageCount} pages` : 'Document ready'}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </AppModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  newChatButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  newChatButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  filterBar: {
    flexDirection: 'row',
    padding: 3,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingTop: 8,
  },
  convCard: {
    marginBottom: 10,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardMain: {
    flex: 1,
    marginRight: 10,
  },
  convTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  docBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  docBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  convDate: {
    fontSize: 11,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionIconButton: {
    padding: 8,
  },
  starText: {
    fontSize: 20,
  },
  trashText: {
    fontSize: 16,
  },
  pickerScroll: {
    maxHeight: 340,
    marginTop: 8,
  },
  pickerDocItem: {
    padding: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  pickerDocTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  pickerDocMeta: {
    fontSize: 12,
  },
  pickerEmpty: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  pickerBrowseButton: {
    marginTop: 16,
    minWidth: 160,
  },
});
