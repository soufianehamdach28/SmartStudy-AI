import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { Flashcard } from '@smartstudy/shared';
import { useTheme } from '../../../shared/theme';

interface FlashcardViewerProps {
  card: Flashcard;
  isFlipped: boolean;
  onFlip: () => void;
}

export function FlashcardViewer({
  card,
  isFlipped,
  onFlip,
}: FlashcardViewerProps) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const { theme } = useTheme();
  const { colors, radii, shadows } = theme;

  useEffect(() => {
    Animated.spring(animatedValue, {
      toValue: isFlipped ? 180 : 0,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
  }, [isFlipped, animatedValue]);

  const frontInterpolate = animatedValue.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });

  const backInterpolate = animatedValue.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  const frontAnimatedStyle = {
    transform: [{ rotateY: frontInterpolate }],
  };

  const backAnimatedStyle = {
    transform: [{ rotateY: backInterpolate }],
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onFlip}
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel={`Flashcard. Currently showing ${isFlipped ? 'answer' : 'question'}. Tap to flip.`}
      testID="flashcard-touchable"
    >
      {/* Front Card (Question) */}
      <Animated.View
        style={[
          styles.card,
          shadows.md,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radii.xl,
          },
          frontAnimatedStyle,
        ]}
        testID="flashcard-front"
      >
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.full,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: colors.primary }]}>
              QUESTION
            </Text>
          </View>
          <Text style={[styles.flipHint, { color: colors.textMuted }]}>
            Tap to reveal answer ↻
          </Text>
        </View>

        <View style={styles.contentContainer}>
          <Text style={[styles.questionText, { color: colors.textPrimary }]}>
            {card.front}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={[styles.footerNote, { color: colors.textMuted }]}>
            Question side
          </Text>
        </View>
      </Animated.View>

      {/* Back Card (Answer) */}
      <Animated.View
        style={[
          styles.card,
          shadows.md,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.success,
            borderRadius: radii.xl,
          },
          backAnimatedStyle,
        ]}
        testID="flashcard-back"
      >
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.successSoft,
                borderRadius: radii.full,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: colors.success }]}>
              ANSWER
            </Text>
          </View>
          <Text style={[styles.flipHint, { color: colors.textMuted }]}>
            Tap to view question ↻
          </Text>
        </View>

        <View style={styles.contentContainer}>
          <Text style={[styles.answerText, { color: colors.textPrimary }]}>
            {card.back}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={[styles.footerNote, { color: colors.textMuted }]}>
            Answer side
          </Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 380,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    padding: 24,
    borderWidth: 1.5,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  flipHint: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  questionText: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 30,
  },
  answerText: {
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 28,
  },
  cardFooter: {
    alignItems: 'center',
  },
  footerNote: {
    fontSize: 12,
  },
});
