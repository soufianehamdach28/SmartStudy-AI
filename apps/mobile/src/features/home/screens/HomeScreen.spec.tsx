import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { DocumentResponse, UsageQuotaResponse } from '@smartstudy/shared';
import { TabNavigationContext } from '../../../app/navigation/TabNavigationContext';
import { EmptyView } from '../../../shared/components/EmptyView';
import { ErrorView } from '../../../shared/components/ErrorView';
import { LoadingView } from '../../../shared/components/LoadingView';
import { OfflineView } from '../../../shared/components/OfflineView';
import { useAuthStore } from '../../auth/store/auth.store';
import * as useDocumentsModule from '../../documents/hooks/useDocuments';
import * as useUsageModule from '../../profile/hooks/useUsage';
import { HomeScreen } from './HomeScreen';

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

jest.mock('../../documents/hooks/useDocuments');
jest.mock('../../profile/hooks/useUsage');

describe('HomeScreen', () => {
  const mockNavigateToTab = jest.fn();
  const mockRefetchDocs = jest.fn();
  const mockRefetchUsage = jest.fn();

  const mockReadyDoc: DocumentResponse = {
    id: 'doc-ready-1',
    userId: 'user-1',
    title: 'Organic Chemistry Notes.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 204800,
    status: 'READY',
    errorMessage: null,
    pageCount: 18,
    summary: null,
    createdAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-11-18T10:01:00.000Z',
  };

  const mockProcessingDoc: DocumentResponse = {
    id: 'doc-proc-2',
    userId: 'user-1',
    title: 'Linear Algebra.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 102400,
    status: 'PROCESSING',
    errorMessage: null,
    pageCount: null,
    summary: null,
    createdAt: '2026-11-18T11:00:00.000Z',
    updatedAt: '2026-11-18T11:00:00.000Z',
  };

  const mockQuota: UsageQuotaResponse = {
    dailyLimit: 20,
    dailyUsed: 5,
    dailyRemaining: 15,
    monthlyLimit: 300,
    monthlyUsed: 42,
    monthlyRemaining: 258,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseNetworkStatus.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
      isOffline: false,
      connectionType: 'wifi',
    });

    act(() => {
      useAuthStore.setState({
        user: {
          id: 'user-1',
          email: 'soufiane@smartstudy.ai',
          role: 'STUDENT',
          createdAt: '2026-11-01T00:00:00.000Z',
        },
        status: 'authenticated',
        error: null,
      });
    });

    (useUsageModule.useUsage as jest.Mock).mockReturnValue({
      data: mockQuota,
      refetch: mockRefetchUsage,
    });
  });

  const renderHome = () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <TabNavigationContext.Provider
            value={{ activeTab: 'Home', navigateToTab: mockNavigateToTab }}
          >
            <HomeScreen />
          </TabNavigationContext.Provider>
        </SafeAreaProvider>,
      );
    });
    return renderer;
  };

  it('renders LoadingView while documents are loading', () => {
    (useDocumentsModule.useDocuments as jest.Mock).mockReturnValue({
      isLoading: true,
      isError: false,
      data: undefined,
      refetch: mockRefetchDocs,
      isRefetching: false,
    });

    const renderer = renderHome();
    expect(renderer.root.findByType(LoadingView)).toBeDefined();
  });

  it('renders ErrorView online and OfflineView offline when documents fail to load', () => {
    (useDocumentsModule.useDocuments as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error('Server unreachable'),
      data: undefined,
      refetch: mockRefetchDocs,
      isRefetching: false,
    });

    const onlineRenderer = renderHome();
    expect(onlineRenderer.root.findByType(ErrorView)).toBeDefined();

    mockUseNetworkStatus.mockReturnValue({
      isConnected: false,
      isInternetReachable: false,
      isOffline: true,
      connectionType: 'none',
    });

    const offlineRenderer = renderHome();
    expect(offlineRenderer.root.findByType(OfflineView)).toBeDefined();
  });

  it('renders EmptyView when user has no documents and switches to Library on action', () => {
    (useDocumentsModule.useDocuments as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], total: 0, page: 1, limit: 10, totalPages: 1 },
      refetch: mockRefetchDocs,
      isRefetching: false,
    });

    const renderer = renderHome();
    const emptyView = renderer.root.findByType(EmptyView);
    expect(emptyView).toBeDefined();

    act(() => {
      emptyView.props.onAction();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('Library');
  });

  it('renders greeting, Continue Learning card, recent documents, and AI quota summary', () => {
    (useDocumentsModule.useDocuments as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [mockReadyDoc, mockProcessingDoc],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      refetch: mockRefetchDocs,
      isRefetching: false,
    });

    const renderer = renderHome();
    const root = renderer.root;

    const allTexts = root.findAllByType('Text' as any).map((n) => n.props.children);
    expect(allTexts).toContain('Hello, Soufiane');
    expect(allTexts).toContain('Organic Chemistry Notes.pdf');
    expect(allTexts).toContain('15 / 20 left today');
    expect(allTexts).toContain('42 of 300 monthly AI requests used');

    expect(root.findByProps({ testID: 'home-continue-card' })).toBeDefined();
    expect(
      root.findByProps({ testID: `home-recent-doc-${mockReadyDoc.id}` }),
    ).toBeDefined();
    expect(
      root.findByProps({ testID: `home-recent-doc-${mockProcessingDoc.id}` }),
    ).toBeDefined();
    expect(root.findByProps({ testID: 'home-quota-card' })).toBeDefined();
  });

  it('navigates directly to Summary, Flashcards, Quiz, and Chat from Continue Learning shortcuts', () => {
    (useDocumentsModule.useDocuments as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [mockReadyDoc],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      refetch: mockRefetchDocs,
      isRefetching: false,
    });

    const renderer = renderHome();
    const root = renderer.root;
    const expectedParams = {
      documentId: mockReadyDoc.id,
      documentTitle: mockReadyDoc.title,
    };

    act(() => {
      root.findByProps({ testID: 'home-continue-summary' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('DocumentSummary', expectedParams);

    act(() => {
      root.findByProps({ testID: 'home-continue-flashcards' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Flashcards', expectedParams);

    act(() => {
      root.findByProps({ testID: 'home-continue-quiz' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Quiz', expectedParams);

    act(() => {
      root.findByProps({ testID: 'home-continue-chat' }).props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Chat', expectedParams);
  });

  it('switches to Profile, Library, and AiTutor tabs from dashboard controls', () => {
    (useDocumentsModule.useDocuments as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [mockReadyDoc],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
      refetch: mockRefetchDocs,
      isRefetching: false,
    });

    const renderer = renderHome();
    const root = renderer.root;

    act(() => {
      root.findByProps({ testID: 'home-profile-button' }).props.onPress();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('Profile');

    act(() => {
      root.findByProps({ testID: 'home-quick-library' }).props.onPress();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('Library');

    act(() => {
      root.findByProps({ testID: 'home-quick-tutor' }).props.onPress();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('AiTutor');

    act(() => {
      root.findByProps({ testID: 'home-see-all-documents' }).props.onPress();
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('Library');
  });
});
