import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { DocumentResponse } from '@smartstudy/shared';
import type { AppNavigationProp } from '../../../app/navigation/types';
import {
  AppInput,
  AppText,
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineView,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useTheme } from '../../../shared/theme';
import { parseDocumentErrorMessage } from '../api/documents.api';
import { DocumentCard } from '../components/DocumentCard';
import { UploadProgressModal } from '../components/UploadProgressModal';
import {
  useDeleteDocument,
  useDocuments,
  useUploadDocument,
} from '../hooks/useDocuments';
import { pickCourseDocument } from '../lib/document-picker';

export type StatusFilter = 'ALL' | 'READY' | 'PROCESSING' | 'FAILED';

const FILTER_CHIPS: ReadonlyArray<{ key: StatusFilter; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'READY', label: 'Ready' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'FAILED', label: 'Failed' },
];

export function DocumentsScreen() {
  const navigation = useNavigation<AppNavigationProp>();
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useDocuments({ page: 1, limit: 50 });

  const uploadMutation = useUploadDocument();
  const deleteMutation = useDeleteDocument();

  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [uploadingFileName, setUploadingFileName] = useState('');
  const [uploadPercent, setUploadPercent] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const documents = useMemo(() => data?.items ?? [], [data?.items]);

  const filteredDocuments = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return documents.filter((doc) => {
      const matchesSearch =
        normalizedQuery.length === 0 ||
        doc.title.toLowerCase().includes(normalizedQuery);

      if (!matchesSearch) {
        return false;
      }

      switch (statusFilter) {
        case 'READY':
          return doc.status === 'READY';
        case 'PROCESSING':
          return doc.status === 'UPLOADED' || doc.status === 'PROCESSING';
        case 'FAILED':
          return doc.status === 'FAILED';
        case 'ALL':
        default:
          return true;
      }
    });
  }, [documents, searchQuery, statusFilter]);

  const handlePickAndUpload = async () => {
    if (isOffline) {
      Alert.alert(
        'Offline',
        'Cannot upload documents while offline. Please reconnect to the internet.',
      );
      return;
    }

    try {
      const file = await pickCourseDocument();
      if (!file) {
        return; // User cancelled
      }

      setUploadingFileName(file.name);
      setUploadPercent(0);
      setUploadModalVisible(true);

      const uploaded = await uploadMutation.mutateAsync({
        file: {
          uri: file.uri,
          name: file.name,
          type: file.type,
        },
        onProgress: (pct) => {
          setUploadPercent(pct);
        },
      });

      setUploadModalVisible(false);
      if (uploaded?.document) {
        navigation.navigate('DocumentDetail', {
          documentId: uploaded.document.id,
          documentTitle: uploaded.document.title,
        });
      }
    } catch (err) {
      setUploadModalVisible(false);
      const friendlyMessage = parseDocumentErrorMessage(err);
      Alert.alert('Upload Failed', friendlyMessage);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await deleteMutation.mutateAsync(docId);
    } catch (err) {
      const friendlyMessage = parseDocumentErrorMessage(err);
      Alert.alert('Delete Failed', friendlyMessage);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  const renderContent = () => {
    if (isLoading) {
      return <LoadingView message="Loading your courses..." />;
    }

    if (isError) {
      if (isOffline) {
        return (
          <OfflineView
            title="Courses Offline"
            message="Cannot load courses while offline. Please check your connection."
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

    if (documents.length === 0) {
      return (
        <EmptyView
          title="No courses yet"
          description="Import your first PDF or TXT course document (up to 10 MB) to generate summaries, flashcards, quizzes, and chat with AI."
          actionLabel="Import Course"
          onAction={handlePickAndUpload}
        />
      );
    }

    return (
      <View style={styles.content}>
        <View
          style={[
            styles.controlsContainer,
            {
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: spacing.sm,
            },
          ]}
        >
          <AppInput
            placeholder="Search documents by title..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftIcon="search"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            testID="library-search-input"
          />

          <View
            style={[
              styles.filtersRow,
              { marginTop: spacing.sm, gap: spacing.sm },
            ]}
          >
            {FILTER_CHIPS.map((chip) => {
              const isSelected = statusFilter === chip.key;
              return (
                <Pressable
                  key={chip.key}
                  onPress={() => setStatusFilter(chip.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  testID={`library-filter-${chip.key}`}
                  style={[
                    styles.filterChip,
                    {
                      borderRadius: radii.full,
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.surface,
                      borderColor: isSelected
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: isSelected
                          ? colors.textOnPrimary
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {filteredDocuments.length === 0 ? (
          <EmptyView
            title="No matching documents"
            description="Try adjusting your search query or status filter."
            actionLabel="Reset filters"
            onAction={handleResetFilters}
          />
        ) : (
          <FlatList<DocumentResponse>
            data={filteredDocuments}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <DocumentCard
                document={item}
                onPress={() => {
                  navigation.navigate('DocumentDetail', {
                    documentId: item.id,
                    documentTitle: item.title,
                  });
                }}
                onFlashcardsPress={() => {
                  if (item.status === 'READY') {
                    navigation.navigate('Flashcards', {
                      documentId: item.id,
                      documentTitle: item.title,
                    });
                  }
                }}
                onQuizPress={() => {
                  if (item.status === 'READY') {
                    navigation.navigate('Quiz', {
                      documentId: item.id,
                      documentTitle: item.title,
                    });
                  }
                }}
                onChatPress={() => {
                  if (item.status === 'READY') {
                    navigation.navigate('Chat', {
                      documentId: item.id,
                      documentTitle: item.title,
                    });
                  }
                }}
                onDelete={() => handleDelete(item.id)}
                isDeleting={
                  deleteMutation.isPending &&
                  deleteMutation.variables === item.id
                }
              />
            )}
            contentContainerStyle={[
              styles.listContent,
              { padding: spacing.lg },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => {
                  refetch();
                }}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      {/* Header bar */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          },
        ]}
      >
        <View style={styles.headerTitleContainer}>
          <AppText variant="screenTitle">Library</AppText>
          <AppText variant="supporting" color={colors.textSecondary}>
            PDF or TXT • Max 10 MB
          </AppText>
        </View>

        <TouchableOpacity
          style={[
            styles.importButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radii.md,
              paddingHorizontal: spacing.lg,
            },
          ]}
          onPress={handlePickAndUpload}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Import document"
          testID="header-import-button"
        >
          <Text
            style={[styles.importButtonText, { color: colors.textOnPrimary }]}
          >
            + Import
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main content */}
      <View style={styles.content}>{renderContent()}</View>

      {/* Upload Progress Modal */}
      <UploadProgressModal
        visible={uploadModalVisible}
        fileName={uploadingFileName}
        progressPercent={uploadPercent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerTitleContainer: {
    flex: 1,
    marginRight: 12,
  },
  importButton: {
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  importButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  controlsContainer: {
    width: '100%',
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    flexGrow: 1,
  },
});
