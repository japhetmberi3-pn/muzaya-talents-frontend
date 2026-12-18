import {
  Fraunces_500Medium_Italic,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  Fraunces_800ExtraBold_Italic,
} from '@expo-google-fonts/fraunces';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Wordmark } from '@/components/Wordmark';
import { AppStoreProvider, useApp } from '@/store/app-store';
import { ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Cache des données serveur : réutilise ce qui est déjà chargé (économie de données, §6.2).
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, gcTime: 10 * 60_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

export default function RootLayout() {
  const [loaded] = useFonts({
    Fraunces_500Medium_Italic,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    Fraunces_800ExtraBold_Italic,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AppStoreProvider>
            <ThemedStack />
          </AppStoreProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function ThemedStack() {
  const { colors, isDark } = useTheme();
  const { status } = useApp();

  // Tant que la session est relue, on garde l'écran de chargement (pas d'écran sans compte).
  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: colors.paper }}>
        <Wordmark size={30} />
        <ActivityIndicator color={colors.laterite} />
      </View>
    );
  }

  const authed = status === 'authed';
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        {/* Connexion et inscription : toujours accessibles (la vérification se fait une fois connecté). */}
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        {/* Écrans réservés aux comptes connectés : un invité est renvoyé vers l'accueil. */}
        <Stack.Protected guard={authed}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="reels" options={{ animation: 'fade_from_bottom', contentStyle: { backgroundColor: colors.black } }} />
          <Stack.Screen name="compose/[type]" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="new-message" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="post/[id]" />
          <Stack.Screen name="article/[id]" />
          <Stack.Screen name="profile/[username]" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="report" />
          <Stack.Screen name="blocked" />
          <Stack.Screen name="delete-account" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
