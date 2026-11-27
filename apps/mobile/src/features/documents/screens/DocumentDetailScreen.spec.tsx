import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { DocumentResponse } from '@smartstudy/shared';
import { ErrorView } from '../../../shared/components/ErrorView';
import { LoadingView } from '../../../shared/components/LoadingView';
import { OfflineView } from '../../../shared/components/OfflineView';
import * as useDocumentsModule from '../hooks/useDocuments';
import { DocumentDetailScreen } from './DocumentDetailScreen';

const mockUseNetworkStatus = jest.fn();
jest.mock('../../../shared/hooks/useNetworkStatus', () => ({
  useNetworkStatus: () => mockUseNetworkStatus(),
}));

jest.mock('../hooks/useDocuments');
jest.spyOn(Alert, 'alert');

describe('DocumentDetailScreen', () => {
  const mockGoBack = jest.fn();
  const mockNavigate = jest.fn();
  const mockNavigation = {
    goBack: mockGoBack,
    navigate: mockNavigate,
  };

  const mockRoute = {
    key: 'DocumentDetail-1',
    name: 'DocumentDetail' as const,
    params: {
      documentId: 'doc-123',
      documentTitle: 'Astrophysics 101.pdf',
    },
  };

  const mockReadyDocument: DocumentResponse = {
    id: 'doc-123',
    userId: 'user-1',
    title: 'Astrophysics 101.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 512000,
    status: 'READY',
    errorMessage: null,
    pageCount: 24,
    summary: '# Summary\nStars and galaxies.',
    createdAt: '2026-11-18T12:00:00.000Z',
    updatedAt: '2026-11-18T12:05:00.000Z',
  };

  const mockRefetch = jest.fn();
  const mockDeleteMutateAsync = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseNetworkStatus.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
      isOffline: false,
      connectionType: 'wifi',
    });

    (useDocumentsModule.useDeleteDocument as jest.Mock).mockReturnValue({
      mutateAsync: mockDeleteMutateAsync,
      isPending: false,
    });
  });

  const renderScreen = () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <DocumentDetailScreen
            navigation={mockNavigation as any}
            route={mockRoute as any}
          />
        </SafeAreaProvider>,
      );
    });
    return renderer;
  };

  it('renders LoadingView while document is fetching', () => {
    (useDocumentsModule.useDocument as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: mockRefetch,
      isRefetching: false,
    });

    const renderer = renderScreen();
    expect(renderer.root.findByType(LoadingView)).toBeDefined();
  });

  it('renders ErrorView online and OfflineView offline when query fails', () => {
    (useDocumentsModule.useDocument as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Not found'),
      refetch: mockRefetch,
      isRefetching: false,
    });

    const onlineRenderer = renderScreen();
    expect(onlineRenderer.root.findByType(ErrorView)).toBeDefined();

    mockUseNetworkStatus.mockReturnValue({
      isConnected: false,
      isInternetReachable: false,
      isOffline: true,
      connectionType: 'none',
    });

    const offlineRenderer = renderScreen();
    expect(offlineRenderer.root.findByType(OfflineView)).toBeDefined();
  });

  it('renders metadata and navigates to Summary, Flashcards, Quiz, and Chat when READY', () => {
    (useDocumentsModule.useDocument as jest.Mock).mockReturnValue({
      data: mockReadyDocument,
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      isRefetching: false,
    });

    const renderer = renderScreen();
    const root = renderer.root;

    expect(root.findByProps({ testID: 'hub-metadata-card' })).toBeDefined();
    expect(root.findAllByProps({ testID: 'hub-processing-card' })).toHaveLength(
      0,
    );
    expect(root.findAllByProps({ testID: 'hub-failed-card' })).toHaveLength(0);

    const expectedParams = {
      documentId: 'doc-123',
      documentTitle: 'Astrophysics 101.pdf',
    };

    act(() => {
      root.findByProps({ testID: 'hub-action-summary' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('DocumentSummary', expectedParams);

    act(() => {
      root.findByProps({ testID: 'hub-action-flashcards' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Flashcards', expectedParams);

    act(() => {
      root.findByProps({ testID: 'hub-action-quiz' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Quiz', expectedParams);

    act(() => {
      root.findByProps({ testID: 'hub-action-chat' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Chat', expectedParams);
  });

  it('shows processing card and hides study tools while document is PROCESSING', () => {
    (useDocumentsModule.useDocument as jest.Mock).mockReturnValue({
      data: {
        ...mockReadyDocument,
        status: 'PROCESSING',
        pageCount: null,
        summary: null,
      },
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      isRefetching: false,
    });

    const renderer = renderScreen();
    const root = renderer.root;

    expect(root.findByProps({ testID: 'hub-processing-card' })).toBeDefined();
    expect(root.findAllByProps({ testID: 'hub-action-summary' })).toHaveLength(
      0,
    );
    expect(root.findAllByProps({ testID: 'hub-action-chat' })).toHaveLength(0);
  });

  it('shows failed card with errorMessage and hides study tools when FAILED', () => {
    (useDocumentsModule.useDocument as jest.Mock).mockReturnValue({
      data: {
        ...mockReadyDocument,
        status: 'FAILED',
        errorMessage: 'No extractable text layer found in PDF.',
        summary: null,
      },
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      isRefetching: false,
    });

    const renderer = renderScreen();
    const root = renderer.root;

    expect(root.findByProps({ testID: 'hub-failed-card' })).toBeDefined();
    expect(root.findAllByProps({ testID: 'hub-action-summary' })).toHaveLength(
      0,
    );

    const texts = root.findAllByType('Text' as any).map((n) => n.props.children);
    expect(texts).toContain('No extractable text layer found in PDF.');
  });

  it('supports back navigation and deletes document after confirmation', async () => {
    mockDeleteMutateAsync.mockResolvedValueOnce(undefined);
    (useDocumentsModule.useDocument as jest.Mock).mockReturnValue({
      data: mockReadyDocument,
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      isRefetching: false,
    });

    const renderer = renderScreen();
    const root = renderer.root;

    act(() => {
      root.findByProps({ testID: 'document-hub-header-back' }).props.onPress();
    });
    expect(mockGoBack).toHaveBeenCalledTimes(1);

    act(() => {
      root.findByProps({ testID: 'hub-delete-button' }).props.onPress();
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'Delete Document',
      expect.stringContaining('Astrophysics 101.pdf'),
      expect.any(Array),
    );

    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2];
    const deleteAction = buttons.find(
      (b: { text: string }) => b.text === 'Delete',
    );
    await act(async () => {
      await deleteAction.onPress();
    });

    expect(mockDeleteMutateAsync).toHaveBeenCalledWith('doc-123');
    expect(mockGoBack).toHaveBeenCalledTimes(2);
  });
});
