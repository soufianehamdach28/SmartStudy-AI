import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { AuthNavigationProp } from '../../../app/navigation/types';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppIcon,
  AppText,
  type AppIconName,
} from '../../../shared/components';
import { useTheme } from '../../../shared/theme';

interface FeatureHighlight {
  icon: AppIconName;
  title: string;
  description: string;
}

const FEATURE_HIGHLIGHTS: ReadonlyArray<FeatureHighlight> = [
  {
    icon: 'summary',
    title: 'Concise Summaries',
    description:
      'Key concepts and takeaways extracted from your PDFs and notes.',
  },
  {
    icon: 'flashcards',
    title: 'Flashcards & Quizzes',
    description:
      'Active recall cards and scored practice quizzes with explanations.',
  },
  {
    icon: 'chat',
    title: 'Cited AI Tutor',
    description:
      'Ask questions and verify every answer against source page excerpts.',
  },
];

export function WelcomeScreen() {
  const navigation = useNavigation<AuthNavigationProp>();
  const { theme } = useTheme();
  const { colors, radii, spacing } = theme;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      testID="welcome-screen"
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { padding: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroSection}>
          <AppBadge
            label="SmartStudy AI"
            tone="primary"
            icon="sparkles"
            style={styles.badge}
          />
          <AppText variant="screenTitle" style={styles.title}>
            Your AI-powered learning companion
          </AppText>
          <AppText
            variant="body"
            color={colors.textSecondary}
            style={styles.subtitle}
          >
            Import your course documents to generate structured summaries,
            flashcards, quizzes, and chat with cited answers.
          </AppText>
        </View>

        <AppCard variant="elevated" style={styles.featureCard}>
          <View style={[styles.featureList, { gap: spacing.lg }]}>
            {FEATURE_HIGHLIGHTS.map((item) => (
              <View key={item.title} style={styles.featureRow}>
                <View
                  style={[
                    styles.featureIconBox,
                    {
                      backgroundColor: colors.primarySoft,
                      borderRadius: radii.md,
                    },
                  ]}
                >
                  <AppIcon name={item.icon} size={20} color={colors.primary} />
                </View>
                <View style={styles.featureText}>
                  <AppText variant="cardTitle">{item.title}</AppText>
                  <AppText
                    variant="supporting"
                    color={colors.textSecondary}
                    style={styles.featureDescription}
                  >
                    {item.description}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
        </AppCard>

        <View style={[styles.actions, { gap: spacing.md }]}>
          <AppButton
            label="Get started"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => navigation.navigate('Register')}
            testID="welcome-get-started-button"
          />
          <AppButton
            label="I already have an account"
            variant="outline"
            size="lg"
            fullWidth
            onPress={() => navigation.navigate('Login')}
            testID="welcome-sign-in-button"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  heroSection: {
    marginTop: 12,
    marginBottom: 24,
  },
  badge: {
    marginBottom: 16,
  },
  title: {
    marginBottom: 10,
  },
  subtitle: {
    lineHeight: 22,
  },
  featureCard: {
    marginBottom: 28,
  },
  featureList: {
    width: '100%',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  featureText: {
    flex: 1,
  },
  featureDescription: {
    marginTop: 2,
  },
  actions: {
    width: '100%',
  },
});
