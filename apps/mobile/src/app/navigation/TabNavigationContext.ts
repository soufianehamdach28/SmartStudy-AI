import { createContext, useContext } from 'react';
import type { MainTabName } from './types';

export interface TabNavigationContextValue {
  activeTab: MainTabName;
  navigateToTab: (tab: MainTabName) => void;
}

const defaultTabNavigation: TabNavigationContextValue = {
  activeTab: 'Home',
  navigateToTab: () => {},
};

export const TabNavigationContext = createContext<TabNavigationContextValue>(
  defaultTabNavigation,
);

export function useTabNavigation(): TabNavigationContextValue {
  return useContext(TabNavigationContext);
}
