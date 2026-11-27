import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import type { Conversation } from '@smartstudy/shared';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import { useTheme } from '../../../shared/theme';
import {
  useDeleteConversation,
  useDocumentConversations,
} from '../hooks/useChat';

export interface ConversationHistoryModalProps {
  visible: boolean;
  documentId: string;
  activeConversationId?: string;
  onSelectConversation: (conversationId: string) => void;
  onNewChat: () => void;
  onClose: () => void;
}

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

export function ConversationHistoryModal({
  visible,
  documentId,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onClose,
}: ConversationHistoryModalProps) {
  const { theme } = useTheme();
  const { colors, radii, shadows } = theme;
  const [filterFavorites, setFilterFavorites] = useState(false);

  const { data, isLoading } = useDocumentConversations(documentId);
  const deleteMutation = useDeleteConversation();

  const isFavorite = useFavoritesStore((state) => state.isFavorite);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  const items = data?.items ?? [];
  const filteredItems = filterFavorites
    ? items.filter((c) => isFavorite('CONVERSATION', c.id))
    : items;

  const allTabTextColor = !filterFavorites
    ? colors.textPrimary
    : colors.textSecondary;
  const favTabTextColor = filterFavorites
    ? colors.textPrimary
    : colors.textSecondary;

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      testID="conversation-history-modal"
    >
      <TouchableWithoutFeedback onPress={onClose} testID="history-backdrop">
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <TouchableWithoutFeedback>
            <View
              style={[styles.sheet, { backgroundColor: colors.surface }]}
              testID="history-sheet"
            >
              {/* Header */}
              <View style={styles.header}>
                <View>
                  <Text
                    style={[styles.headerTitle, { color: colors.textPrimary }]}
                  >
                    Chat History
                  </Text>
                  <Text
                    style={[
                      styles.headerSubtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Saved conversations for this document
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.closeButton,
                    { backgroundColor: colors.surfaceSecondary },
                  ]}
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close history"
                  testID="close-history-button"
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

              {/* Action Buttons: New Chat + Filter Tabs */}
              <View style={styles.controlsRow}>
                <TouchableOpacity
                  style={[
                    styles.newChatButton,
                    {
                      backgroundColor: colors.primary,
                      borderRadius: radii.md,
                    },
                  ]}
                  onPress={() => {
                    onNewChat();
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Start new chat"
                  testID="new-chat-button"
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

                <View
                  style={[
                    styles.filterTabs,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderRadius: radii.md,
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
                    testID="filter-all-button"
                  >
                    <Text
                      style={[styles.filterTabText, { color: allTabTextColor }]}
                    >
                      All ({items.length})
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
                    testID="filter-favorites-button"
                  >
                    <Text
                      style={[styles.filterTabText, { color: favTabTextColor }]}
                    >
                      ★ Favorites
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Conversations List */}
              {isLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text
                    style={[
                      styles.loadingText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Loading history...
                  </Text>
                </View>
              ) : filteredItems.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyIcon}>
                    {filterFavorites ? '⭐' : '💬'}
                  </Text>
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    {filterFavorites
                      ? 'No favorite conversations yet.'
                      : 'No previous conversations found.'}
                  </Text>
                </View>
              ) : (
                <FlatList<Conversation>
                  data={filteredItems}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => {
                    const isActive = item.id === activeConversationId;
                    const favorited = isFavorite('CONVERSATION', item.id);

                    const itemBg = isActive
                      ? colors.primarySoft
                      : colors.surfaceSecondary;
                    const itemBorder = isActive
                      ? colors.primary
                      : colors.border;
                    const itemTitleColor = isActive
                      ? colors.primary
                      : colors.textPrimary;
                    const starColor = favorited
                      ? colors.warning
                      : colors.textMuted;

                    return (
                      <TouchableOpacity
                        style={[
                          styles.itemCard,
                          {
                            backgroundColor: itemBg,
                            borderColor: itemBorder,
                            borderRadius: radii.md,
                          },
                        ]}
                        onPress={() => {
                          onSelectConversation(item.id);
                          onClose();
                        }}
                        activeOpacity={0.7}
                        testID={`conversation-item-${item.id}`}
                      >
                        <View style={styles.itemMain}>
                          <View style={styles.itemTitleRow}>
                            <Text
                              style={[
                                styles.itemTitle,
                                { color: itemTitleColor },
                              ]}
                              numberOfLines={1}
                            >
                              {item.title}
                            </Text>
                            {isActive && (
                              <View
                                style={[
                                  styles.activeBadge,
                                  { backgroundColor: colors.primarySoft },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.activeBadgeText,
                                    { color: colors.primary },
                                  ]}
                                >
                                  Active
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text
                            style={[
                              styles.itemDate,
                              { color: colors.textMuted },
                            ]}
                          >
                            {formatDate(item.createdAt)}
                          </Text>
                        </View>

                        {/* Favorite & Delete Actions */}
                        <View style={styles.itemActions}>
                          <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() =>
                              toggleFavorite('CONVERSATION', item.id)
                            }
                            accessibilityRole="button"
                            accessibilityLabel={
                              favorited
                                ? 'Remove from favorites'
                                : 'Add to favorites'
                            }
                            testID={`favorite-button-${item.id}`}
                          >
                            <Text style={[styles.starText, { color: starColor }]}>
                              {favorited ? '★' : '☆'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() => handleDelete(item)}
                            accessibilityRole="button"
                            accessibilityLabel="Delete conversation"
                            testID={`delete-conversation-${item.id}`}
                          >
                            <Text style={styles.trashText}>🗑️</Text>
                          </TouchableOpacity>
                        </View>
                      </TouchableOpacity>
                    );
                  }}
                  contentContainerStyle={styles.listContent}
                  testID="history-list"
                />
              )}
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
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    minHeight: 380,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  newChatButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  newChatButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  filterTabs: {
    flexDirection: 'row',
    padding: 3,
  },
  filterTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    marginTop: 8,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
  },
  listContent: {
    paddingBottom: 20,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  itemMain: {
    flex: 1,
    marginRight: 8,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  activeBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  itemDate: {
    fontSize: 11,
    marginTop: 3,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    padding: 6,
  },
  starText: {
    fontSize: 18,
  },
  trashText: {
    fontSize: 14,
  },
});
