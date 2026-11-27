import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { QuizAttemptResponse, QuizQuestion } from '@smartstudy/shared';
import { useTheme } from '../../../shared/theme';

interface ScoreReviewModalProps {
  visible: boolean;
  attempt: QuizAttemptResponse | null;
  questions: QuizQuestion[];
  onClose: () => void;
  onRetry: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ScoreReviewModal({
  visible,
  attempt,
  questions,
  onClose,
  onRetry,
}: ScoreReviewModalProps) {
  const { theme } = useTheme();
  const { colors, radii } = theme;

  if (!attempt) return null;

  const isPassed = attempt.score >= 70;
  const questionMap = new Map<string, QuizQuestion>();
  for (const q of questions) {
    questionMap.set(q.id, q);
  }

  const scoreCardBg = isPassed ? colors.successSoft : colors.warningSoft;
  const scoreCardBorder = isPassed ? colors.success : colors.warning;
  const scoreTextColor = isPassed ? colors.success : colors.warning;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        testID="score-review-modal"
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
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Quiz Results
          </Text>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close results"
            style={styles.closeButton}
          >
            <Text style={[styles.closeButtonText, { color: colors.primary }]}>
              Done
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Score Card */}
          <View
            style={[
              styles.scoreCard,
              {
                backgroundColor: scoreCardBg,
                borderColor: scoreCardBorder,
                borderRadius: radii.xl,
              },
            ]}
            testID="score-card"
          >
            <Text style={styles.scoreEmoji}>{isPassed ? '🎉' : '💪'}</Text>
            <Text style={[styles.scorePercentage, { color: scoreTextColor }]}>
              {Math.round(attempt.score)}%
            </Text>
            <Text style={[styles.scoreFraction, { color: colors.textPrimary }]}>
              {attempt.correctCount} of {attempt.totalQuestions} questions correct
            </Text>
            <Text style={[styles.scoreMessage, { color: colors.textSecondary }]}>
              {isPassed
                ? 'Great job! You demonstrated solid comprehension.'
                : 'Keep practicing! Review the explanations below to master the topic.'}
            </Text>
          </View>

          {/* AI Disclaimer */}
          <View
            style={[
              styles.disclaimerBanner,
              {
                backgroundColor: colors.warningSoft,
                borderColor: colors.warning,
                borderRadius: radii.md,
              },
            ]}
          >
            <Text style={[styles.disclaimerText, { color: colors.warning }]}>
              ⚠️ <Text style={styles.disclaimerBold}>AI Disclaimer:</Text> AI
              answers may be incorrect. Refer to your original course document
              for definitive facts.
            </Text>
          </View>

          {/* Question Breakdown */}
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Question Breakdown
          </Text>
          {attempt.answers.map((ans, index) => {
            const question = questionMap.get(ans.questionId);
            const userChoiceText =
              question?.options[ans.selectedIndex] ?? 'No answer';
            const correctChoiceText =
              question?.options[ans.correctIndex] ?? '';

            const itemBorderColor = ans.isCorrect
              ? colors.success
              : colors.danger;
            const badgeBgColor = ans.isCorrect
              ? colors.successSoft
              : colors.dangerSoft;
            const badgeTextColor = ans.isCorrect
              ? colors.success
              : colors.danger;

            return (
              <View
                key={ans.questionId}
                style={[
                  styles.reviewItem,
                  {
                    backgroundColor: colors.surface,
                    borderColor: itemBorderColor,
                    borderRadius: radii.lg,
                  },
                ]}
                testID={`review-item-${index}`}
              >
                <View style={styles.reviewItemHeader}>
                  <Text
                    style={[
                      styles.questionIndex,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Question {index + 1}
                  </Text>
                  <View
                    style={[styles.resultBadge, { backgroundColor: badgeBgColor }]}
                  >
                    <Text
                      style={[
                        styles.resultBadgeText,
                        { color: badgeTextColor },
                      ]}
                    >
                      {ans.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                    </Text>
                  </View>
                </View>

                {question && (
                  <Text
                    style={[
                      styles.questionPrompt,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {question.prompt}
                  </Text>
                )}

                {/* Selected Choice */}
                <View style={styles.choiceRow}>
                  <Text
                    style={[styles.choiceLabel, { color: colors.textSecondary }]}
                  >
                    Your answer:
                  </Text>
                  <Text
                    style={[
                      styles.choiceValue,
                      styles.choiceValueBold,
                      { color: badgeTextColor },
                    ]}
                  >
                    ({OPTION_LETTERS[ans.selectedIndex]}) {userChoiceText}
                  </Text>
                </View>

                {/* Correct Choice if user was wrong */}
                {!ans.isCorrect && (
                  <View style={styles.choiceRow}>
                    <Text
                      style={[
                        styles.choiceLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Correct answer:
                    </Text>
                    <Text
                      style={[
                        styles.choiceValue,
                        styles.choiceValueBold,
                        { color: colors.success },
                      ]}
                    >
                      ({OPTION_LETTERS[ans.correctIndex]}) {correctChoiceText}
                    </Text>
                  </View>
                )}

                {/* Explanation */}
                <View
                  style={[
                    styles.explanationBox,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderLeftColor: colors.primary,
                      borderRadius: radii.md,
                    },
                  ]}
                >
                  <Text
                    style={[styles.explanationTitle, { color: colors.primary }]}
                  >
                    💡 Explanation
                  </Text>
                  <Text
                    style={[
                      styles.explanationText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {ans.explanation}
                  </Text>
                </View>
              </View>
            );
          })}

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.retryButton,
                {
                  backgroundColor: colors.primary,
                  borderRadius: radii.lg,
                },
              ]}
              onPress={onRetry}
              accessibilityRole="button"
              accessibilityLabel="Try quiz again"
            >
              <Text
                style={[styles.retryButtonText, { color: colors.textOnPrimary }]}
              >
                🔄 Try Quiz Again
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  scoreCard: {
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    marginBottom: 16,
  },
  scoreEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  scorePercentage: {
    fontSize: 48,
    fontWeight: '800',
  },
  scoreFraction: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  scoreMessage: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  disclaimerBanner: {
    borderWidth: 1,
    padding: 12,
    marginBottom: 20,
  },
  disclaimerText: {
    fontSize: 12,
    lineHeight: 16,
  },
  disclaimerBold: {
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  reviewItem: {
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
  },
  reviewItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  questionIndex: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  resultBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  questionPrompt: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 12,
  },
  choiceRow: {
    marginBottom: 8,
  },
  choiceLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  choiceValue: {
    fontSize: 14,
    lineHeight: 20,
  },
  choiceValueBold: {
    fontWeight: '600',
  },
  explanationBox: {
    padding: 12,
    marginTop: 8,
    borderLeftWidth: 3,
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  explanationText: {
    fontSize: 13,
    lineHeight: 18,
  },
  actionRow: {
    marginTop: 16,
    marginBottom: 20,
  },
  retryButton: {
    minHeight: 48,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
