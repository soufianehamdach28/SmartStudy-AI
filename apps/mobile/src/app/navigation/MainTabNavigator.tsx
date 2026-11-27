import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { AiTutorScreen } from '../../features/chat/screens/AiTutorScreen';
import { DocumentsScreen } from '../../features/documents/screens/DocumentsScreen';
import { HomeScreen } from '../../features/home/screens/HomeScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import {
  AppIcon,
  AppText,
  type AppIconName,
} from '../../shared/components';
import { useTheme } from '../../shared/theme';
import {
  TabNavigationContext,
  useTabNavigation,
} from './TabNavigationContext';
import type { AppStackParamList, MainTabName } from './types';

export { useTabNavigation };

interface TabConfig {
  name: MainTabName;
  label: string;
  icon: AppIconName;
}

const TABS: ReadonlyArray<TabConfig> = [
  { name: 'Home', label: 'Home', icon: 'home' },
  { name: 'Library', label: 'Library', icon: 'library' },
  { name: 'AiTutor', label: 'AI Tutor', icon: 'tutor' },
  { name: 'Profile', label: 'Profile', icon: 'profile' },
];

export interface MainTabNavigatorProps {
  route?: RouteProp<AppStackParamList, 'MainTabs'>;
}

export function MainTabNavigator({ route }: MainTabNavigatorProps) {
  const initialTab: MainTabName = route?.params?.initialTab ?? 'Home';
  const [activeTab, setActiveTab] = useState<MainTabName>(initialTab);
  const [visitedTabs, setVisitedTabs] = useState<
    Partial<Record<MainTabName, boolean>>
  >(() => ({
    [initialTab]: true,
  }));

  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { colors, radii, shadows } = theme;

  const navigateToTab = useCallback((tab: MainTabName) => {
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  }, []);

  useEffect(() => {
    const requestedTab = route?.params?.initialTab;
    if (requestedTab) {
      navigateToTab(requestedTab);
    }
  }, [route?.params?.initialTab, navigateToTab]);

  const contextValue = useMemo(
    () => ({
      activeTab,
      navigateToTab,
    }),
    [activeTab, navigateToTab],
  );

  const renderTabContent = (tabName: MainTabName) => {
    switch (tabName) {
      case 'Home':
        return <HomeScreen />;
      case 'Library':
        return <DocumentsScreen />;
      case 'AiTutor':
        return <AiTutorScreen />;
      case 'Profile':
        return <ProfileScreen />;
    }
  };

  const bottomInset = Math.max(insets.bottom, 10);

  return (
    <TabNavigationContext.Provider value={contextValue}>
      <View
        style={[styles.container, { backgroundColor: colors.background }]}
        testID="main-tab-navigator"
      >
        <View style={styles.screenArea}>
          {TABS.map((tab) => {
            const isVisited = Boolean(visitedTabs[tab.name]);
            if (!isVisited) {
              return null;
            }
            const isActive = activeTab === tab.name;

            return (
              <View
                key={tab.name}
                style={[styles.tabPane, isActive ? null : styles.hiddenTab]}
                testID={`tab-pane-${tab.name}`}
              >
                {renderTabContent(tab.name)}
              </View>
            );
          })}
        </View>

        {/* Floating Island Navigation Bar */}
        <View style={[styles.floatingContainer, { paddingBottom: bottomInset }]}>
          <View
            accessibilityRole="tablist"
            testID="main-tab-bar"
            style={[
              styles.floatingIsland,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radii.full,
              },
              shadows.md,
            ]}
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.name;

              return (
                <Pressable
                  key={tab.name}
                  onPress={() => navigateToTab(tab.name)}
                  accessibilityRole="tab"
                  accessibilityLabel={tab.label}
                  accessibilityState={{ selected: isActive }}
                  testID={`tab-button-${tab.name}`}
                  hitSlop={8}
                  style={styles.tabButton}
                >
                  {isActive ? (
                    <View
                      style={[
                        styles.activePill,
                        {
                          backgroundColor: colors.primarySoft,
                          borderRadius: radii.full,
                        },
                      ]}
                    >
                      <AppIcon
                        name={tab.icon}
                        size={18}
                        color={colors.primary}
                      />
                      <AppText
                        variant="metadata"
                        color={colors.primary}
                        style={styles.activeLabel}
                      >
                        {tab.label}
                      </AppText>
                    </View>
                  ) : (
                    <View style={styles.inactiveIconWrapper}>
                      <AppIcon
                        name={tab.icon}
                        size={20}
                        color={colors.textMuted}
                      />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </TabNavigationContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  hiddenTab: {
    display: 'none',
  },
  floatingContainer: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  floatingIsland: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    minHeight: 58,
    borderWidth: 1,
  },
  tabButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
  },
  activeLabel: {
    fontWeight: '600',
  },
  inactiveIconWrapper: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
