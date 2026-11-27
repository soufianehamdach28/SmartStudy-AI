import React, { useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../../app/navigation/types';
import {
  AppHeader,
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineView,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import { useTheme } from '../../../shared/theme';
import { parseDocumentErrorMessage } from '../api/documents.api';
import { FlashcardViewer } from '../components/FlashcardViewer';
import {
  useFlashcards,
  useRegenerateFlashcards,
} from '../hooks/useFlashcards';

type Props = NativeStackScreenProps<AppStackParamList, 'Flashcards'>;

export function FlashcardsScreen({ route, navigation }: Props) {
  const { documentId, documentTitle } = route.params;

  const { data, isLoading, isError, error, refetch, isRefetching } =
    useFlashcards(documentId);
  const regenerateMutation = useRegenerateFlashcards(documentId);
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, radii, shadows } = theme;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [filterFavoritesOnly, setFilterFavoritesOnly] = useState(false);

  const isFavorite = useFavoritesStore((state) => state.isFavorite);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);

  const allFlashcards = data?.flashcards ?? [];
  const flashcards = filterFavoritesOnly
    ? allFlashcards.filter((card) => isFavorite('FLASHCARD', card.id))
    : allFlashcards;

  const totalCards = flashcards.length;
  const currentCard = flashcards[currentIndex];
  const isCurrentCardFavorite = currentCard
    ? isFavorite('FLASHCARD', currentCard.id)
    : false;

  const handleNext = () => {
    if (currentIndex < totalCards - 1) {
      setIsFlipped(false);
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  const handleRestart = () => {
    setIsFlipped(false);
    setCurrentIndex(0);
    setIsCompleted(false);
  };

  const handleRegenerate = async () => {
    if (isOffline) {
      Alert.alert('Offline', 'Cannot regenerate flashcards while offline.');
      return;
    }

    try {
      await regenerateMutation.mutateAsync(10);
      handleRestart();
    } catch (err) {
      Alert.alert('Regeneration Failed', parseDocumentErrorMessage(err));
    }
  };

  const isWorking = isLoading || isRefetching || regenerateMutation.isPending;
  const progressPercent =
    totalCards > 0 ? Math.round(((currentIndex + 1) / totalCards) * 100) : 0;

  const filterChipBg = filterFavoritesOnly
    ? colors.warningSoft
    : colors.surface;
  const filterChipBorder = filterFavoritesOnly ? colors.warning : colors.border;
  const filterChipTextColor = filterFavoritesOnly
    ? colors.warning
    : colors.textSecondary;
  const prevButtonTextColor =
    currentIndex === 0 ? colors.textMuted : colors.textPrimary;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
      testID="flashcards-screen"
    >
      {/* Top App Bar */}
      <AppHeader
        title={documentTitle}
        subtitle="Flashcards"
        onBack={() => navigation.goBack()}
        rightActions={
          <TouchableOpacity
            onPress={handleRegenerate}
            disabled={isWorking}
            style={[
              styles.appBarAction,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.md,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Regenerate flashcards"
          >
            <Text style={[styles.appBarActionText, { color: colors.primary }]}>
              ↻
            </Text>
          </TouchableOpacity>
        }
        testID="flashcards-header"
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
          Verify answers with course materials.
        </Text>
      </View>

      {/* Screen States */}
      {isWorking && !data ? (
        <LoadingView message="Generating flashcards with AI..." />
      ) : isError ? (
        isOffline ? (
          <OfflineView
            title="Flashcards Offline"
            message="Cannot load flashcards while offline. Please check your connection."
            onRetry={refetch}
          />
        ) : (
          <ErrorView
            message={parseDocumentErrorMessage(error)}
            onRetry={refetch}
          />
        )
      ) : totalCards === 0 ? (
        filterFavoritesOnly ? (
          <EmptyView
            title="No favorite flashcards"
            description="You haven't starred any flashcards yet. Tap the star icon on any card to study it here."
            actionLabel="Show All Cards"
            onAction={() => {
              setFilterFavoritesOnly(false);
              setCurrentIndex(0);
              setIsFlipped(false);
              setIsCompleted(false);
            }}
          />
        ) : (
          <EmptyView
            title="No flashcards available"
            description="We couldn't generate flashcards for this document."
            actionLabel="Generate Now"
            onAction={handleRegenerate}
          />
        )
      ) : isCompleted ? (
        /* Completion View */
        <View
          style={styles.completedContainer}
          testID="flashcards-completed-view"
        >
          <View
            style={[
              styles.completedCard,
              shadows.md,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.xl,
              },
            ]}
          >
            <Text style={styles.completedEmoji}>🎉</Text>
            <Text style={[styles.completedTitle, { color: colors.textPrimary }]}>
              Great Study Session!
            </Text>
            <Text
              style={[styles.completedSubtitle, { color: colors.textSecondary }]}
            >
              You reviewed all {totalCards} flashcards in this set.
            </Text>

            <TouchableOpacity
              style={[
                styles.primaryActionButton,
                {
                  backgroundColor: colors.primary,
                  borderRadius: radii.md,
                },
              ]}
              onPress={handleRestart}
              accessibilityRole="button"
              accessibilityLabel="Review again"
            >
              <Text
                style={[
                  styles.primaryActionButtonText,
                  { color: colors.textOnPrimary },
                ]}
              >
                Review Again
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.secondaryActionButton,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: radii.md,
                },
              ]}
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Back to documents"
            >
              <Text
                style={[
                  styles.secondaryActionButtonText,
                  { color: colors.textPrimary },
                ]}
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Flashcard Study Flow */
        <View style={styles.studyContainer}>
          {/* Progress Header */}
          <View style={styles.progressHeader}>
            <View style={styles.progressRow}>
              <View style={styles.cardCountGroup}>
                <Text
                  style={[
                    styles.progressCountText,
                    { color: colors.textPrimary },
                  ]}
                >
                  Card {currentIndex + 1} of {totalCards}
                </Text>
                {Boolean(currentCard) && (
                  <TouchableOpacity
                    style={styles.cardFavoriteButton}
                    onPress={() =>
                      currentCard &&
                      toggleFavorite('FLASHCARD', currentCard.id)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={
                      isCurrentCardFavorite
                        ? 'Remove from favorites'
                        : 'Add to favorites'
                    }
                    testID="favorite-flashcard-button"
                  >
                    <Text
                      style={[styles.cardStarIcon, { color: colors.warning }]}
                    >
                      {isCurrentCardFavorite ? '★' : '☆'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.filterGroup}>
                <TouchableOpacity
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: filterChipBg,
                      borderColor: filterChipBorder,
                      borderRadius: radii.full,
                    },
                  ]}
                  onPress={() => {
                    setFilterFavoritesOnly(!filterFavoritesOnly);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                    setIsCompleted(false);
                  }}
                  testID="filter-favorites-flashcards"
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: filterChipTextColor },
                    ]}
                  >
                    {filterFavoritesOnly ? '★ Starred' : '☆ Filter Starred'}
                  </Text>
                </TouchableOpacity>
                <Text
                  style={[
                    styles.progressPercentText,
                    { color: colors.primary },
                  ]}
                >
                  {progressPercent}%
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.progressBarTrack,
                { backgroundColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${progressPercent}%`,
                  },
                ]}
                testID="flashcard-progress-bar"
              />
            </View>
          </View>

          {/* Interactive Card */}
          <View style={styles.cardWrapper}>
            <FlashcardViewer
              card={currentCard}
              isFlipped={isFlipped}
              onFlip={handleFlip}
            />
          </View>

          {/* Navigation Controls */}
          <View style={styles.navigationControls}>
            <TouchableOpacity
              style={[
                styles.navButton,
                styles.navButtonSecondary,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
                currentIndex === 0 && styles.navButtonDisabled,
              ]}
              onPress={handlePrev}
              disabled={currentIndex === 0}
              accessibilityRole="button"
              accessibilityLabel="Previous card"
            >
              <Text
                style={[
                  styles.navButtonSecondaryText,
                  { color: prevButtonTextColor },
                ]}
              >
                ← Prev
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navButton, { backgroundColor: colors.primary }]}
              onPress={handleNext}
              accessibilityRole="button"
              accessibilityLabel={
                currentIndex === totalCards - 1 ? 'Finish review' : 'Next card'
              }
            >
              <Text
                style={[
                  styles.navButtonPrimaryText,
                  { color: colors.textOnPrimary },
                ]}
              >
                {currentIndex === totalCards - 1 ? 'Finish ✓' : 'Next →'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  appBarAction: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBarActionText: {
    fontSize: 18,
    fontWeight: '600',
  },
  disclaimerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginTop: 10,
  },
  disclaimerIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  disclaimerBold: {
    fontWeight: '700',
  },
  studyContainer: {
    flex: 1,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  progressHeader: {
    marginTop: 14,
    marginBottom: 8,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardCountGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardFavoriteButton: {
    padding: 4,
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardStarIcon: {
    fontSize: 18,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  progressCountText: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressPercentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  cardWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 12,
  },
  navigationControls: {
    flexDirection: 'row',
    gap: 12,
  },
  navButton: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonSecondary: {
    borderWidth: 1,
  },
  navButtonSecondaryText: {
    fontSize: 15,
    fontWeight: '600',
  },
  navButtonPrimaryText: {
    fontSize: 15,
    fontWeight: '600',
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
  completedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  completedCard: {
    width: '100%',
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
  },
  completedEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  completedTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  completedSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  primaryActionButton: {
    width: '100%',
    minHeight: 48,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  primaryActionButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryActionButton: {
    width: '100%',
    minHeight: 44,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
