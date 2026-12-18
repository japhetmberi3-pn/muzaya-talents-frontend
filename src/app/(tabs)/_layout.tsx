import { Feather } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { FanMenu } from '@/components/FanMenu';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Avatar, Tap } from '@/components/ui';
import { useQuery } from '@tanstack/react-query';
import { chatApi } from '@/api';
import { useApp } from '@/store/app-store';
import { fonts, makeStyles, useTheme } from '@/theme';

const META: Record<string, { label: string; icon: keyof typeof Feather.glyphMap }> = {
  index: { label: 'Accueil', icon: 'home' },
  discover: { label: 'Découvrir', icon: 'compass' },
  create: { label: 'Publier', icon: 'plus' },
  messages: { label: 'Messages', icon: 'message-square' },
  profile: { label: 'Profil', icon: 'user' },
};

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useS();
  const { me } = useApp();
  const { data } = useQuery({ queryKey: ['conversations'], queryFn: chatApi.list, refetchInterval: 30_000 });
  const unread = data?.meta.unreadConversations ?? 0;
  const [fan, setFan] = useState(false);
  // Sur l'accueil plein écran, la barre passe en noir (comme TikTok).
  const immersive = state.routes[state.index]?.name === 'index';
  const on = immersive ? '#FFFFFF' : colors.ink;
  const off = immersive ? 'rgba(255,255,255,0.55)' : colors.faint;
  const padBottom = Math.max(insets.bottom, 10);

  return (
    <View style={[s.bar, { paddingBottom: padBottom }, immersive && { backgroundColor: '#000', borderColor: '#000' }]}>
      <FanMenu open={fan} onClose={() => setFan(false)} bottom={padBottom + 28} />
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const meta = META[route.name];
        if (!meta) return null;

        const onPress = () => {
          if (Platform.OS !== 'web') Haptics.selectionAsync();
          if (!focused) navigateToTab(route.key);
        };

        if (route.name === 'create') {
          return (
            <Tap
              key={route.key}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setFan(true);
              }}
              style={s.item}
              scale={0.9}
              accessibilityLabel="Publier ou contacter"
            >
              <View style={s.create}>
                <Feather name="plus" size={24} color="#14231E" />
              </View>
            </Tap>
          );
        }

        return (
          <Tap key={route.key} onPress={onPress} style={s.item} scale={0.92}>
            {route.name === 'profile' ? (
              <View style={{ borderRadius: 16, borderWidth: 2, borderColor: focused ? on : 'transparent', padding: 1 }}>
                {me && <Avatar user={me} size={24} />}
              </View>
            ) : (
              <View>
                <Feather name={meta.icon} size={22} color={focused ? on : off} />
                {route.name === 'messages' && unread > 0 && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{unread}</Text>
                  </View>
                )}
              </View>
            )}
            <Text style={[s.label, { color: focused ? on : off, fontFamily: focused ? fonts.bodyHeavy : fonts.bodySemi }]}>
              {meta.label}
            </Text>
          </Tap>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { authed, status } = useApp();
  const { colors } = useTheme();
  if (status === 'loading') return null;
  if (!authed) return <Redirect href="/(auth)/welcome" />;

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.paper } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="create" />
      <Tabs.Screen name="messages" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const useS = makeStyles((colors) => ({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.line,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 48 },
  label: { fontSize: 10.5, letterSpacing: 0.2 },
  create: {
    width: 50,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.ochre,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.laterite,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.onAccent, fontFamily: fonts.bodyHeavy, fontSize: 9.5 },
}));
