import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Citation, Message } from '@smartstudy/shared';
import type { AppStackParamList } from '../../../app/navigation/types';
import {
  AppIcon,
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineView,
  type AppIconName,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import { useTheme } from '../../../shared/theme';
import { parseChatErrorMessage } from '../api/chat.api';
import {
  useConversation,
  useCreateConversation,
  useSendMessage,
} from '../hooks/useChat';
import { ChatInputBar } from '../components/ChatInputBar';
import { ConversationHistoryModal } from '../components/ConversationHistoryModal';
import { MessageBubble } from '../components/MessageBubble';
import { SourceExcerptModal } from '../components/SourceExcerptModal';

export type ChatScreenProps = NativeStackScreenProps<AppStackParamList, 'Chat'>;

interface PromptChip {
  id: string;
  label: string;
  prompt: string;
  icon: AppIconName;
}

const PROMPT_CHIPS: ReadonlyArray<PromptChip> = [
  {
    id: 'summarize',
    label: 'Summarize Concepts',
    prompt: 'Summarize the core concepts and key takeaways of this course.',
    icon: 'summary',
  },
  {
    id: 'flashcards',
    label: 'Key Definitions',
    prompt: 'What are the most essential terms and definitions in this document?',
    icon: 'flashcards',
  },
  {
    id: 'quiz',
    label: 'Practice Quiz',
    prompt: 'Generate 3 practice questions with answers to test my understanding.',
    icon: 'quiz',
  },
  {
    id: 'explain',
    label: 'Explain in Simple Terms',
    prompt: 'Explain the main topic of this course in simple, easy-to-understand terms.',
    icon: 'sparkles',
  },
];

export function ChatScreen({ route, navigation }: ChatScreenProps) {
  const { documentId, documentTitle, conversationId: initialConversationId } =
    route.params;

  const { theme } = useTheme();
  const { colors, radii } = theme;

  const [conversationId, setConversationId] = useState<string | undefined>(
    initialConversationId,
  );
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(
    null,
  );
  const [historyModalVisible, setHistoryModalVisible] = useState(false);

  const flatListRef = useRef<FlatList<Message>>(null);
  const { isOffline } = useNetworkStatus();

  const isFavorite = useFavoritesStore((state) => state.isFavorite);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const isFav = conversationId
    ? isFavorite('CONVERSATION', conversationId)
    : false;
  const starColor = isFav ? colors.warning : colors.textMuted;

  const createConversationMutation = useCreateConversation();

  const handleCreateNewChat = async () => {
    if (isOffline) {
      Alert.alert('Offline', 'Cannot create a new chat while offline.');
      return;
    }

    try {
      const newConv = await createConversationMutation.mutateAsync({
        documentId,
      });
      setConversationId(newConv.id);
    } catch (err) {
      Alert.alert('Unable to Create Chat', parseChatErrorMessage(err));
    }
  };

  // If no conversationId was passed in route params, initialize one on mount
  useEffect(() => {
    if (!conversationId) {
      createConversationMutation
        .mutateAsync({ documentId })
        .then((newConv) => {
          setConversationId(newConv.id);
        })
        .catch((err) => {
          Alert.alert(
            'Conversation Error',
            parseChatErrorMessage(err),
            [{ text: 'Go Back', onPress: () => navigation.goBack() }],
          );
        });
    }
  }, [conversationId, createConversationMutation, documentId, navigation]);

  const {
    data: conversation,
    isLoading,
    isError,
    error,
    refetch,
  } = useConversation(conversationId);

  const sendMessageMutation = useSendMessage(conversationId ?? '');

  const messages = conversation?.messages ?? [];

  const handleSend = async (content: string) => {
    if (!conversationId) return;

    try {
      await sendMessageMutation.mutateAsync(content);
      // Small timeout to allow FlatList rendering before scrolling to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (err) {
      Alert.alert('Unable to Send', parseChatErrorMessage(err));
    }
  };

  const handleCitationPress = (citation: Citation) => {
    setSelectedCitation(citation);
  };

  const renderContent = () => {
    if (!conversationId || isLoading || createConversationMutation.isPending) {
      return <LoadingView message="Opening chat session..." />;
    }

    if (isError) {
      if (isOffline) {
        return (
          <OfflineView
            title="Chat Offline"
            message="Cannot load conversation while offline. Please check your connection."
            onRetry={() => {
              refetch();
            }}
          />
        );
      }
      return (
        <ErrorView
          message={parseChatErrorMessage(error)}
          onRetry={() => {
            refetch();
          }}
        />
      );
    }

    if (messages.length === 0) {
      return (
        <EmptyView
          icon="tutor"
          title="Ask a Question"
          description="Type your question below or pick a prompt chip. The AI tutor will answer using only verified excerpts from this document."
        />
      );
    }

    return (
      <FlatList<Message>
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            onCitationPress={handleCitationPress}
          />
        )}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
        testID="chat-messages-list"
      />
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.surface }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={[styles.screen, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
        testID="chat-screen"
      >
        {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          testID="chat-back-button"
        >
          <AppIcon name="back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text
            style={[styles.headerTitle, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {documentTitle}
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
            Document Chat
          </Text>
        </View>

        <View style={styles.headerActions}>
          {Boolean(conversationId) && (
            <TouchableOpacity
              style={styles.headerActionButton}
              onPress={() =>
                conversationId &&
                toggleFavorite('CONVERSATION', conversationId)
              }
              accessibilityRole="button"
              accessibilityLabel={
                isFav ? 'Unstar conversation' : 'Star conversation'
              }
              testID="chat-favorite-button"
            >
              <AppIcon
                name={isFav ? 'star' : 'starOutline'}
                size={20}
                color={starColor}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.historyButton,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
                borderRadius: radii.md,
              },
            ]}
            onPress={() => setHistoryModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Open chat history"
            testID="chat-history-button"
          >
            <AppIcon name="history" size={13} color={colors.primary} />
            <Text
              style={[
                styles.historyButtonText,
                { color: colors.primary },
              ]}
            >
              History
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Mandatory AI Disclaimer Banner */}
      <View
        style={[
          styles.disclaimerBanner,
          {
            backgroundColor: colors.warningSoft,
            borderBottomColor: colors.warning,
          },
        ]}
        testID="ai-disclaimer-banner"
      >
        <Text style={[styles.disclaimerText, { color: colors.warning }]}>
          ⚠️ AI answers may be incorrect. Verify citations with course materials.
        </Text>
      </View>

      {/* Main chat messages or state */}
      <View style={styles.body}>{renderContent()}</View>

      {/* Quick Prompt Suggestion Chips */}
      <View style={styles.promptChipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.promptChipsContent}
          testID="chat-prompt-chips"
        >
          {PROMPT_CHIPS.map((chip) => (
            <TouchableOpacity
              key={chip.id}
              style={[
                styles.promptChip,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.full,
                },
              ]}
              onPress={() => handleSend(chip.prompt)}
              disabled={
                !conversationId ||
                isLoading ||
                createConversationMutation.isPending ||
                sendMessageMutation.isPending ||
                isOffline
              }
              accessibilityRole="button"
              accessibilityLabel={chip.label}
              testID={`chat-prompt-chip-${chip.id}`}
            >
              <AppIcon name={chip.icon} size={13} color={colors.primary} />
              <Text
                style={[
                  styles.promptChipText,
                  { color: colors.textPrimary },
                ]}
              >
                {chip.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Input Bar */}
      <ChatInputBar
        onSend={handleSend}
        disabled={
          !conversationId ||
          isLoading ||
          createConversationMutation.isPending ||
          sendMessageMutation.isPending ||
          isOffline
        }
        placeholder={
          isOffline
            ? 'You are offline — reconnect to send messages'
            : 'Ask a question about this course...'
        }
      />

      {/* Source Excerpt Modal */}
      <SourceExcerptModal
        visible={Boolean(selectedCitation)}
        citation={selectedCitation}
        documentTitle={documentTitle}
        onClose={() => setSelectedCitation(null)}
      />

      {/* Conversation History Modal */}
      <ConversationHistoryModal
        visible={historyModalVisible}
        documentId={documentId}
        activeConversationId={conversationId}
        onSelectConversation={(id) => setConversationId(id)}
        onNewChat={handleCreateNewChat}
        onClose={() => setHistoryModalVisible(false)}
      />
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    paddingRight: 12,
    paddingVertical: 4,
  },
  backButtonText: {
    fontSize: 24,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 8,
  },
  headerActionButton: {
    padding: 6,
  },
  starIcon: {
    fontSize: 20,
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  historyButtonText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  disclaimerBanner: {
    borderBottomWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  disclaimerText: {
    fontSize: 12,
    textAlign: 'center',
  },
  body: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 12,
  },
  promptChipsContainer: {
    paddingVertical: 6,
  },
  promptChipsContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  promptChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
