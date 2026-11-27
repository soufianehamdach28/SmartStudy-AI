import React, { useMemo } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabNavigation } from '../../../app/navigation/TabNavigationContext';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppIcon,
  AppText,
} from '../../../shared/components';
import { useFavoritesStore } from '../../../shared/store/favorites.store';
import { useTheme, type ThemePreference } from '../../../shared/theme';
import { useAuthStore } from '../../auth/store/auth.store';
import { useUsage } from '../hooks/useUsage';

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  icon: 'sun' | 'moon' | 'system';
}> = [
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
  { value: 'system', label: 'System', icon: 'system' },
];

function getInitials(email?: string): string {
  if (!email) return 'ST';
  const clean = email.split('@')[0]?.trim() ?? '';
  if (clean.length === 0) return 'ST';
  if (clean.length === 1) return clean.toUpperCase();
  return (clean[0] + clean[1]).toUpperCase();
}

function formatDate(isoString?: string): string {
  if (!isoString) return 'Recently';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString([], {
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recently';
  }
}

export function ProfileScreen() {
  const { theme, preference, setPreference } = useTheme();
  const { colors, radii, spacing } = theme;
  const { navigateToTab } = useTabNavigation();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const {
    data: usageData,
    refetch: refetchUsage,
    isRefetching,
  } = useUsage();

  const favorites = useFavoritesStore((state) => state.favorites);

  const flashcardCount = useMemo(() => {
    const prefix = 'FLASHCARD:';
    return Object.keys(favorites).filter((k) => k.startsWith(prefix) && favorites[k]).length;
  }, [favorites]);

  const conversationCount = useMemo(() => {
    const prefix = 'CONVERSATION:';
    return Object.keys(favorites).filter((k) => k.startsWith(prefix) && favorites[k]).length;
  }, [favorites]);

  const initials = getInitials(user?.email);
  const memberSince = formatDate(user?.createdAt);

  // Daily quota metrics
  const dailyUsed = usageData?.dailyUsed ?? 0;
  const dailyLimit = usageData?.dailyLimit ?? 20;
  const dailyRemaining = usageData?.dailyRemaining ?? dailyLimit;
  const dailyProgressRatio =
    dailyLimit > 0 ? Math.min(1, Math.max(0, dailyUsed / dailyLimit)) : 0;
  const dailyProgressPercent = `${Math.round(dailyProgressRatio * 100)}%` as const;

  // Monthly quota metrics
  const monthlyUsed = usageData?.monthlyUsed ?? 0;
  const monthlyLimit = usageData?.monthlyLimit ?? 300;
  const monthlyRemaining = usageData?.monthlyRemaining ?? monthlyLimit;
  const monthlyProgressRatio =
    monthlyLimit > 0 ? Math.min(1, Math.max(0, monthlyUsed / monthlyLimit)) : 0;
  const monthlyProgressPercent = `${Math.round(monthlyProgressRatio * 100)}%` as const;

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of SmartStudy AI?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => {
            logout();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
      testID="profile-screen"
    >
      <AppHeader
        title="Profile"
        subtitle="Account & preferences"
        testID="profile-header"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { padding: spacing.lg, gap: spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetchUsage();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Account Summary Card */}
        <AppCard variant="elevated" testID="profile-account-card">
          <View style={styles.accountRow}>
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.full,
                },
              ]}
            >
              <AppText variant="cardTitle" color={colors.primary}>
                {initials}
              </AppText>
            </View>

            <View style={styles.accountInfo}>
              <View style={styles.nameBadgeRow}>
                <AppText variant="cardTitle" numberOfLines={1}>
                  {user?.email ?? 'Student'}
                </AppText>
                {user?.role ? (
                  <AppBadge label={user.role} tone="primary" icon="profile" />
                ) : null}
              </View>

              <AppText variant="supporting" color={colors.textSecondary}>
                SmartStudy AI Student
              </AppText>

              <AppText
                variant="metadata"
                color={colors.textMuted}
                style={styles.memberSince}
              >
                Member since {memberSince}
              </AppText>
            </View>
          </View>
        </AppCard>

        {/* AI Usage Quota Card */}
        <AppCard variant="outlined" testID="profile-quota-card">
          <View style={styles.cardHeaderRow}>
            <View>
              <AppText variant="cardTitle">AI Study Quotas</AppText>
              <AppText variant="supporting" color={colors.textSecondary}>
                Track your AI generation allowances
              </AppText>
            </View>
            <AppBadge
              label={`${dailyRemaining} left today`}
              tone={dailyRemaining <= 2 ? 'warning' : 'primary'}
            />
          </View>

          {/* Daily Quota Progress */}
          <View style={[styles.quotaSection, { marginTop: spacing.md }]}>
            <View style={styles.quotaLabelRow}>
              <AppText variant="bodyMedium">Daily Requests</AppText>
              <AppText variant="supporting" color={colors.textSecondary}>
                {`${dailyUsed} / ${dailyLimit}`}
              </AppText>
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
                    width: dailyProgressPercent,
                    backgroundColor: colors.primary,
                  },
                ]}
                testID="profile-quota-daily-bar"
              />
            </View>
          </View>

          {/* Monthly Quota Progress */}
          <View style={[styles.quotaSection, { marginTop: spacing.md }]}>
            <View style={styles.quotaLabelRow}>
              <AppText variant="bodyMedium">Monthly Requests</AppText>
              <AppText variant="supporting" color={colors.textSecondary}>
                {`${monthlyUsed} / ${monthlyLimit} (${monthlyRemaining} left)`}
              </AppText>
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
                    width: monthlyProgressPercent,
                    backgroundColor: colors.primary,
                  },
                ]}
                testID="profile-quota-monthly-bar"
              />
            </View>
          </View>

          <AppText
            variant="metadata"
            color={colors.textMuted}
            style={[styles.quotaResetNote, { marginTop: spacing.md }]}
          >
            Quotas reset daily based on free-tier limits.
          </AppText>
        </AppCard>

        {/* Study Favorites Overview Card */}
        <AppCard variant="outlined" testID="profile-favorites-card">
          <AppText variant="cardTitle">Study Favorites</AppText>
          <AppText
            variant="supporting"
            color={colors.textSecondary}
            style={styles.cardSubtitle}
          >
            Quickly jump back into your starred study resources
          </AppText>

          <View style={[styles.favoritesStatsRow, { gap: spacing.md }]}>
            <View
              style={[
                styles.favStatBox,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: radii.md,
                },
              ]}
            >
              <View style={styles.favStatHeader}>
                <AppIcon name="star" size={16} color={colors.warning} />
                <AppText
                  variant="cardTitle"
                  color={colors.warning}
                  style={styles.favCount}
                >
                  {flashcardCount}
                </AppText>
              </View>
              <AppText variant="metadata" color={colors.textSecondary}>
                Starred Flashcards
              </AppText>
            </View>

            <View
              style={[
                styles.favStatBox,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: radii.md,
                },
              ]}
            >
              <View style={styles.favStatHeader}>
                <AppIcon name="chat" size={16} color={colors.primary} />
                <AppText
                  variant="cardTitle"
                  color={colors.primary}
                  style={styles.favCount}
                >
                  {conversationCount}
                </AppText>
              </View>
              <AppText variant="metadata" color={colors.textSecondary}>
                Starred Chats
              </AppText>
            </View>
          </View>

          <View style={[styles.favoritesActionsRow, { gap: spacing.sm }]}>
            <AppButton
              label="Browse Library"
              variant="outline"
              size="sm"
              onPress={() => navigateToTab('Library')}
              style={styles.favActionButton}
              testID="profile-fav-library-btn"
            />
            <AppButton
              label="Open AI Tutor"
              variant="secondary"
              size="sm"
              onPress={() => navigateToTab('AiTutor')}
              style={styles.favActionButton}
              testID="profile-fav-tutor-btn"
            />
          </View>
        </AppCard>

        {/* Appearance Theme Card */}
        <AppCard variant="outlined" testID="profile-theme-card">
          <AppText variant="cardTitle" style={{ marginBottom: spacing.xs }}>
            Appearance
          </AppText>
          <AppText
            variant="supporting"
            color={colors.textSecondary}
            style={{ marginBottom: spacing.md }}
          >
            Choose how SmartStudy AI looks on your device.
          </AppText>

          <View style={[styles.themeRow, { gap: spacing.sm }]}>
            {THEME_OPTIONS.map((option) => {
              const isSelected = preference === option.value;
              return (
                <AppButton
                  key={option.value}
                  label={option.label}
                  leftIcon={option.icon}
                  variant={isSelected ? 'primary' : 'outline'}
                  size="sm"
                  onPress={() => {
                    setPreference(option.value);
                  }}
                  style={styles.themeButton}
                  testID={`theme-option-${option.value}`}
                />
              );
            })}
          </View>
        </AppCard>

        {/* Sign Out Action */}
        <AppButton
          label="Sign Out"
          variant="danger"
          fullWidth
          onPress={handleLogout}
          testID="profile-logout-button"
        />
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
    paddingBottom: 40,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  accountInfo: {
    flex: 1,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  memberSince: {
    marginTop: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardSubtitle: {
    marginTop: 2,
    marginBottom: 12,
  },
  quotaSection: {
    width: '100%',
  },
  quotaLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  quotaResetNote: {
    fontStyle: 'italic',
  },
  favoritesStatsRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  favStatBox: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  favCount: {
    marginLeft: 6,
  },
  favoritesActionsRow: {
    flexDirection: 'row',
  },
  favActionButton: {
    flex: 1,
  },
  themeRow: {
    flexDirection: 'row',
  },
  themeButton: {
    flex: 1,
  },
});
