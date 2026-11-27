import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import type { Conversation, DocumentResponse } from '@smartstudy/shared';
import { TabNavigationContext } from '../../../app/navigation/TabNavigationContext';
import { EmptyView } from '../../../shared/components/EmptyView';
import { ErrorView } from '../../../shared/components/ErrorView';
import { LoadingView } from '../../../shared/components/LoadingView';
import { OfflineView } from '../../../shared/components/OfflineView';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import {
  darkColors,
  lightColors,
  ThemeProvider,
  useThemeStore,
} from '../../../shared/theme';
import * as useDocumentsModule from '../../documents/hooks/useDocuments';
import * as useChatModule from '../hooks/useChat';
import { AiTutorScreen } from './AiTutorScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

const mockUseNetworkStatus = jest.fn();
jest.mock('../../../shared/hooks/useNetworkStatus', () => ({
  useNetworkStatus: () => mockUseNetworkStatus(),
}));

jest.mock('../hooks/useChat');
jest.mock('../../documents/hooks/useDocuments');
jest.spyOn(Alert, 'alert');

describe('AiTutorScreen', () => {
  const mockNavigateToTab = jest.fn();
  const mockRefetchConvs = jest.fn();
  const mockRefetchDocs = jest.fn();
  const mockDeleteMutate = jest.fn();

  const mockConversations: Conversation[] = [
    {
      id: 'conv-1',
      userId: 'user-1',
      documentId: 'doc-ready-1',
      title: 'Thermodynamics Discussion',
      createdAt: '2026-11-18T12:00:00.000Z',
    },
    {
      id: 'conv-2',
      userId: 'user-1',
      documentId: 'doc-ready-2',
      title: 'Cell Division Questions',
      createdAt: '2026-11-18T13:00:00.000Z',
    },
  ];

  const mockReadyDocs: DocumentResponse[] = [
    {
      id: 'doc-ready-1',
      userId: 'user-1',
      title: 'Physics Notes.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 102400,
      status: 'READY',
      errorMessage: null,
      pageCount: 12,
      summary: null,
      createdAt: '2026-11-18T10:00:00.000Z',
      updatedAt: '2026-11-18T10:01:00.000Z',
    },
    {
      id: 'doc-ready-2',
      userId: 'user-1',
      title: 'Biology 101.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 204800,
      status: 'READY',
      errorMessage: null,
      pageCount: 25,
      summary: null,
      createdAt: '2026-11-18T11:00:00.000Z',
      updatedAt: '2026-11-18T11:01:00.000Z',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    useFavoritesStore.getState().clearFavorites();
    useThemeStore.setState({ preference: 'light', isHydrated: true });
    mockUseNetworkStatus.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
      isOffline: false,
      connectionType: 'wifi',
    });

    jest.spyOn(useChatModule, 'useConversations').mockReturnValue({
      data: { items: mockConversations, total: 2, page: 1, limit: 50, totalPages: 1 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetchConvs,
      isRefetching: false,
    } as any);

    jest.spyOn(useChatModule, 'useDeleteConversation').mockReturnValue({
      mutateAsync: mockDeleteMutate,
      isPending: false,
    } as any);

    jest.spyOn(useDocumentsModule, 'useDocuments').mockReturnValue({
      data: { items: mockReadyDocs, total: 2, page: 1, limit: 50, totalPages: 1 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetchDocs,
      isRefetching: false,
    } as any);
  });

  const renderScreen = async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <TabNavigationContext.Provider
          value={{ activeTab: 'AiTutor', navigateToTab: mockNavigateToTab }}
        >
          <ThemeProvider>
            <AiTutorScreen />
          </ThemeProvider>
        </TabNavigationContext.Provider>,
      );
    });
    return renderer;
  };

  it('renders loading view while fetching conversations', async () => {
    jest.spyOn(useChatModule, 'useConversations').mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
      refetch: mockRefetchConvs,
      isRefetching: false,
    } as any);

    const renderer = await renderScreen();
    expect(renderer.root.findByType(LoadingView)).toBeDefined();
  });

  it('renders error view and triggers refresh on retry', async () => {
    jest.spyOn(useChatModule, 'useConversations').mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Failed to load chats'),
      refetch: mockRefetchConvs,
      isRefetching: false,
    } as any);

    const renderer = await renderScreen();
    const errorView = renderer.root.findByType(ErrorView);
    expect(errorView.props.message).toBe('Failed to load chats');

    act(() => {
      errorView.props.onRetry();
    });
    expect(mockRefetchConvs).toHaveBeenCalled();
  });

  it('renders OfflineView when conversation fetch fails offline', async () => {
    mockUseNetworkStatus.mockReturnValue({
      isConnected: false,
      isInternetReachable: false,
      isOffline: true,
      connectionType: 'none',
    });

    jest.spyOn(useChatModule, 'useConversations').mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Network error'),
      refetch: mockRefetchConvs,
      isRefetching: false,
    } as any);

    const renderer = await renderScreen();
    const offlineView = renderer.root.findByType(OfflineView);
    expect(offlineView.props.title).toBe('AI Tutor Offline');
  });

  it('renders empty view when there are no conversations and opens document picker modal on action', async () => {
    jest.spyOn(useChatModule, 'useConversations').mockReturnValue({
      data: { items: [], total: 0, page: 1, limit: 50, totalPages: 0 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetchConvs,
      isRefetching: false,
    } as any);

    const renderer = await renderScreen();
    const emptyView = renderer.root.findByType(EmptyView);
    expect(emptyView.props.actionLabel).toBe('Start New Chat');

    act(() => {
      emptyView.props.onAction();
    });

    const pickerModal = renderer.root.findByProps({
      testID: 'new-chat-picker-modal',
    });
    expect(pickerModal.props.visible).toBe(true);
  });

  it('renders conversation cards and navigates to Chat screen on press', async () => {
    const renderer = await renderScreen();
    const card = renderer.root.findByProps({
      testID: 'tutor-conversation-conv-1',
    });

    act(() => {
      card.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Chat', {
      documentId: 'doc-ready-1',
      documentTitle: 'Physics Notes.pdf',
      conversationId: 'conv-1',
    });
  });

  it('toggles favorite star on a conversation card', async () => {
    const renderer = await renderScreen();
    const starBtn = renderer.root.findByProps({
      testID: 'tutor-star-conv-1',
    });

    expect(
      useFavoritesStore.getState().isFavorite('CONVERSATION', 'conv-1'),
    ).toBe(false);

    act(() => {
      starBtn.props.onPress();
    });

    expect(
      useFavoritesStore.getState().isFavorite('CONVERSATION', 'conv-1'),
    ).toBe(true);
  });

  it('filters by starred conversations and shows empty state when none starred', async () => {
    const renderer = await renderScreen();
    const starredTab = renderer.root.findByProps({
      testID: 'ai-tutor-filter-starred',
    });

    act(() => {
      starredTab.props.onPress();
    });

    const emptyView = renderer.root.findByType(EmptyView);
    expect(emptyView.props.title).toBe('No Starred Chats');

    act(() => {
      emptyView.props.onAction();
    });

    // Should reset to all
    expect(
      renderer.root.findByProps({ testID: 'tutor-conversation-conv-1' }),
    ).toBeDefined();
  });

  it('prompts delete confirmation dialog and deletes conversation on confirm', async () => {
    const renderer = await renderScreen();
    const deleteBtn = renderer.root.findByProps({
      testID: 'tutor-delete-conv-1',
    });

    act(() => {
      deleteBtn.props.onPress();
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'Delete Conversation',
      expect.stringContaining('Thermodynamics Discussion'),
      expect.any(Array),
    );

    const alertButtons = (Alert.alert as jest.Mock).mock.calls[0][2];
    const deleteAction = alertButtons.find((b: any) => b.text === 'Delete');

    await act(async () => {
      await deleteAction.onPress();
    });

    expect(mockDeleteMutate).toHaveBeenCalledWith('conv-1');
  });

  it('opens picker modal from header New Chat button and navigates to Chat when selecting a document', async () => {
    const renderer = await renderScreen();
    const newChatBtn = renderer.root.findByProps({
      testID: 'ai-tutor-new-chat-button',
    });

    act(() => {
      newChatBtn.props.onPress();
    });

    const pickerModal = renderer.root.findByProps({
      testID: 'new-chat-picker-modal',
    });
    expect(pickerModal.props.visible).toBe(true);

    const docItem = renderer.root.findByProps({
      testID: 'picker-doc-doc-ready-1',
    });

    act(() => {
      docItem.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('Chat', {
      documentId: 'doc-ready-1',
      documentTitle: 'Physics Notes.pdf',
    });
  });

  it('adapts theme colors between light and dark themes', async () => {
    const renderer = await renderScreen();

    const screenLight = renderer.root.findByProps({
      testID: 'ai-tutor-screen',
    });
    expect(screenLight.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: lightColors.background }),
      ]),
    );

    await act(async () => {
      await useThemeStore.getState().setThemePreference('dark');
    });

    const screenDark = renderer.root.findByProps({
      testID: 'ai-tutor-screen',
    });
    expect(screenDark.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: darkColors.background }),
      ]),
    );
  });
});
