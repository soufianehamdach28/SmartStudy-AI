import { useEffect, useMemo, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { RootNavigator } from './navigation/RootNavigator';
import { useAuthStore } from '../features/auth/store/auth.store';
import { setupNetworkManager } from '../shared/hooks/useNetworkStatus';
import { OfflineBanner } from '../shared/components/OfflineBanner';
import {
  ThemeProvider,
  toNavigationTheme,
  useTheme,
} from '../shared/theme';

function AppShell() {
  const { theme, isDark } = useTheme();
  const navigationTheme = useMemo(() => toNavigationTheme(theme), [theme]);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <OfflineBanner />
      <NavigationContainer theme={navigationTheme}>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}

function App() {
  const loadSession = useAuthStore((state) => state.loadSession);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 2,
            staleTime: 30_000,
          },
        },
      }),
  );

  useEffect(() => {
    loadSession();
    const cleanupNetwork = setupNetworkManager();
    return () => {
      cleanupNetwork();
    };
  }, [loadSession]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppShell />
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

export default App;
