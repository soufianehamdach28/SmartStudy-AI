import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../../../app/navigation/types';
import type { QuizAttemptResponse } from '@smartstudy/shared';
import {
  AppCard,
  AppHeader,
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineView,
} from '../../../shared/components';
import { useNetworkStatus } from '../../../shared/hooks/useNetworkStatus';
import { useTheme } from '../../../shared/theme';
import { parseQuizErrorMessage } from '../api/quiz.api';
import { QuizOptionCard } from '../components/QuizOptionCard';
import { ScoreReviewModal } from '../components/ScoreReviewModal';
import {
  useDocumentQuiz,
  useGenerateNewQuiz,
  useSubmitQuizAttempt,
} from '../hooks/useQuiz';

type Props = NativeStackScreenProps<AppStackParamList, 'Quiz'>;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizScreen({ route, navigation }: Props) {
  const { documentId, documentTitle } = route.params;

  const { data: quiz, isLoading, isError, error, refetch, isRefetching } =
    useDocumentQuiz(documentId);
  const generateNewMutation = useGenerateNewQuiz(documentId);
  const submitMutation = useSubmitQuizAttempt();
  const { isOffline } = useNetworkStatus();
  const { theme } = useTheme();
  const { colors, radii } = theme;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [attemptResult, setAttemptResult] = useState<QuizAttemptResponse | null>(null);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);

  const questions = quiz?.questions ?? [];
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];

  const handleSelectOption = (index: number) => {
    if (!currentQuestion) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: index,
    }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!quiz) return;

    if (isOffline) {
      Alert.alert(
        'Offline',
        'You are currently offline. Please reconnect and try again.',
      );
      return;
    }

    // Check for unanswered questions
    const unansweredCount = questions.filter(
      (q) => selectedAnswers[q.id] === undefined,
    ).length;

    if (unansweredCount > 0) {
      Alert.alert(
        'Incomplete Quiz',
        `You have ${unansweredCount} unanswered question(s). Please answer all questions before submitting.`,
      );
      return;
    }

    try {
      const payload = {
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedIndex: selectedAnswers[q.id],
        })),
      };

      const result = await submitMutation.mutateAsync({
        quizId: quiz.id,
        data: payload,
      });

      setAttemptResult(result);
      setReviewModalVisible(true);
    } catch (err) {
      Alert.alert('Submission Failed', parseQuizErrorMessage(err));
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setAttemptResult(null);
    setReviewModalVisible(false);
  };

  const handleGenerateNew = async () => {
    if (isOffline) {
      Alert.alert(
        'Offline',
        'You are currently offline. Please reconnect and try again.',
      );
      return;
    }

    try {
      await generateNewMutation.mutateAsync(5);
      handleResetQuiz();
    } catch (err) {
      Alert.alert('Quiz Generation Failed', parseQuizErrorMessage(err));
    }
  };

  const isWorking =
    isLoading ||
    isRefetching ||
    generateNewMutation.isPending ||
    submitMutation.isPending;

  const currentSelection = currentQuestion
    ? selectedAnswers[currentQuestion.id]
    : undefined;
  const progressPercent =
    totalQuestions > 0
      ? Math.round(((currentIndex + 1) / totalQuestions) * 100)
      : 0;
  const answeredCount = Object.keys(selectedAnswers).length;
  const prevButtonTextColor =
    currentIndex === 0 ? colors.textMuted : colors.textPrimary;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
      testID="quiz-screen"
    >
      {/* Top App Bar */}
      <AppHeader
        title={documentTitle}
        subtitle="Practice Quiz"
        onBack={() => navigation.goBack()}
        rightActions={
          <TouchableOpacity
            onPress={handleGenerateNew}
            disabled={isWorking}
            style={styles.appBarAction}
            accessibilityRole="button"
            accessibilityLabel="Generate new quiz"
          >
            {generateNewMutation.isPending ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={[styles.appBarActionText, { color: colors.primary }]}>
                ↻
              </Text>
            )}
          </TouchableOpacity>
        }
        testID="quiz-header"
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
          Verify answers against your study material.
        </Text>
      </View>

      {/* Screen States */}
      {isWorking && !quiz ? (
        <LoadingView message="Preparing quiz with AI..." />
      ) : isError ? (
        isOffline ? (
          <OfflineView
            title="Quiz Offline"
            message="Cannot load quiz while offline. Please check your connection."
            onRetry={() => {
              refetch();
            }}
          />
        ) : (
          <ErrorView
            message={parseQuizErrorMessage(error)}
            onRetry={() => {
              refetch();
            }}
          />
        )
      ) : totalQuestions === 0 ? (
        <EmptyView
          title="No quiz available"
          description="Could not generate a quiz for this document."
          actionLabel="Generate Quiz"
          onAction={handleGenerateNew}
        />
      ) : (
        <View style={styles.quizContainer}>
          {/* Progress Header */}
          <View style={styles.progressHeader}>
            <View style={styles.progressRow}>
              <Text
                style={[styles.progressCountText, { color: colors.textPrimary }]}
              >
                Question {currentIndex + 1} of {totalQuestions}
              </Text>
              <Text
                style={[styles.progressAnsweredText, { color: colors.primary }]}
              >
                {answeredCount}/{totalQuestions} answered
              </Text>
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
                    width: `${progressPercent}%`,
                    backgroundColor: colors.primary,
                  },
                ]}
                testID="quiz-progress-bar"
              />
            </View>
          </View>

          {/* Active Question & Options */}
          <ScrollView
            style={styles.questionScroll}
            contentContainerStyle={styles.questionContent}
            showsVerticalScrollIndicator={false}
          >
            <AppCard variant="elevated" style={styles.questionCard}>
              <Text style={[styles.questionPrompt, { color: colors.textPrimary }]}>
                {currentQuestion.prompt}
              </Text>
            </AppCard>

            <View style={styles.optionsList}>
              {currentQuestion.options.map((option, idx) => (
                <QuizOptionCard
                  key={idx}
                  label={OPTION_LETTERS[idx]}
                  optionText={option}
                  isSelected={currentSelection === idx}
                  onSelect={() => handleSelectOption(idx)}
                />
              ))}
            </View>
          </ScrollView>

          {/* Navigation & Submit Controls */}
          <View
            style={[
              styles.footerControls,
              { backgroundColor: colors.background },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.navButton,
                styles.navButtonSecondary,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radii.lg,
                },
                currentIndex === 0 && styles.navButtonDisabled,
              ]}
              onPress={handlePrev}
              disabled={currentIndex === 0}
              accessibilityRole="button"
              accessibilityLabel="Previous question"
            >
              <Text
                style={[
                  styles.navButtonSecondaryText,
                  { color: prevButtonTextColor },
                ]}
              >
                ← Previous
              </Text>
            </TouchableOpacity>

            {currentIndex === totalQuestions - 1 ? (
              <TouchableOpacity
                style={[
                  styles.navButton,
                  {
                    backgroundColor: colors.success,
                    borderRadius: radii.lg,
                  },
                  submitMutation.isPending && styles.navButtonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={submitMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel="Submit quiz"
                testID="submit-quiz-button"
              >
                {submitMutation.isPending ? (
                  <View style={styles.submitPendingRow}>
                    <ActivityIndicator
                      size="small"
                      color={colors.textOnPrimary}
                    />
                    <Text
                      style={[
                        styles.submitButtonText,
                        { color: colors.textOnPrimary },
                      ]}
                    >
                      Grading...
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={[
                      styles.submitButtonText,
                      { color: colors.textOnPrimary },
                    ]}
                  >
                    Submit Quiz ✓
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.navButton,
                  {
                    backgroundColor: colors.primary,
                    borderRadius: radii.lg,
                  },
                ]}
                onPress={handleNext}
                accessibilityRole="button"
                accessibilityLabel="Next question"
              >
                <Text
                  style={[
                    styles.navButtonPrimaryText,
                    { color: colors.textOnPrimary },
                  ]}
                >
                  Next →
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Score Review Modal */}
      <ScoreReviewModal
        visible={reviewModalVisible}
        attempt={attemptResult}
        questions={questions}
        onClose={() => setReviewModalVisible(false)}
        onRetry={handleResetQuiz}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  appBarAction: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBarActionText: {
    fontSize: 20,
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
  quizContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  progressHeader: {
    marginTop: 12,
    marginBottom: 8,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressCountText: {
    fontSize: 14,
    fontWeight: '700',
  },
  progressAnsweredText: {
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
  questionScroll: {
    flex: 1,
  },
  questionContent: {
    paddingVertical: 12,
    paddingBottom: 24,
  },
  questionCard: {
    padding: 20,
    marginBottom: 16,
  },
  questionPrompt: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
  },
  optionsList: {
    marginBottom: 8,
  },
  footerControls: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
  },
  navButton: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 14,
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
  submitPendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  navButtonDisabled: {
    opacity: 0.4,
  },
});
