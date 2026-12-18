import { Feather } from '@expo/vector-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage, feedApi } from '@/api';
import { useUnreadNotifications } from '@/api/hooks';
import { ImmersiveFeed } from '@/components/Immersive';
import { Button, IconButton, Tap } from '@/components/ui';
import type { Post } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, useTheme } from '@/theme';

type Tab = 'following' | 'for-you';

/** Accueil plein écran : « Abonnements » et « Pour toi », une publication par écran. */
export default function Home() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { me } = useApp();
  const focused = useIsFocused();
  const unread = useUnreadNotifications();
  const [tab, setTab] = useState<Tab>('for-you');
  const [height, setHeight] = useState(0);

  // Barre d'état claire sur le fil sombre, puis retour au thème en quittant l'onglet.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(isDark ? 'light' : 'dark');
    }, [isDark]),
  );

  const forYou = useInfiniteQuery({
    queryKey: ['feed', 'for-you', 'immersive'],
    queryFn: ({ pageParam }) => feedApi.forYou(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.meta.nextPage ?? undefined,
    enabled: tab === 'for-you',
  });
  const following = useInfiniteQuery({
    queryKey: ['feed', 'following'],
    queryFn: ({ pageParam }) => feedApi.following(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.meta.next_cursor ?? undefined,
    enabled: tab === 'following',
  });
  const q = (tab === 'for-you' ? forYou : following) as typeof following;

  const posts = useMemo(() => {
    const seen = new Set<string>();
    return (q.data?.pages ?? [])
      .flatMap((p) => p.data as Post[])
      .filter((p) => p.author && (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [q.data]);

  const unverified = me && !me.emailVerified && !me.phoneVerified;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <ImmersiveFeed
        key={tab}
        posts={posts}
        height={height}
        bottomSpace={0}
        paused={!focused}
        loading={q.isLoading}
        footerLoading={q.isFetchingNextPage}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetchingNextPage) q.fetchNextPage();
        }}
        empty={
          q.isError ? (
            <View style={{ alignItems: 'center', gap: 12 }}>
              <Feather name="wifi-off" size={28} color="rgba(255,255,255,0.7)" />
              <Text style={{ color: '#fff', fontFamily: fonts.bodySemi, textAlign: 'center' }}>{errorMessage(q.error)}</Text>
              <Button label="Réessayer" kind="soft" size="sm" onPress={() => q.refetch()} />
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 12 }}>
              <Feather name="feather" size={28} color="rgba(255,255,255,0.7)" />
              <Text style={{ color: '#fff', fontFamily: fonts.bodySemi, textAlign: 'center' }}>
                {tab === 'following' ? 'Suis des artistes pour voir leurs publications ici.' : 'Rien pour l’instant. Sois la première personne à publier !'}
              </Text>
              {tab === 'following' && <Button label="Découvrir des artistes" kind="soft" size="sm" onPress={() => router.push('/(tabs)/discover')} />}
            </View>
          )
        }
      />

      {/* En-tête superposé */}
      <View style={{ position: 'absolute', top: insets.top + 4, left: 8, right: 8, flexDirection: 'row', alignItems: 'center' }} pointerEvents="box-none">
        <IconButton name="bell" color="#fff" badge={unread > 0} onPress={() => router.push('/notifications')} />
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
          {(['following', 'for-you'] as Tab[]).map((t) => (
            <Tap key={t} onPress={() => setTab(t)} scale={0.95} style={{ alignItems: 'center' }}>
              <Text style={{ color: '#fff', opacity: tab === t ? 1 : 0.6, fontFamily: tab === t ? fonts.bodyHeavy : fonts.bodySemi, fontSize: 16 }}>
                {t === 'for-you' ? 'Pour toi' : 'Abonnements'}
              </Text>
              <View style={{ height: 2.5, width: 22, marginTop: 5, borderRadius: 2, backgroundColor: tab === t ? colors.ochre : 'transparent' }} />
            </Tap>
          ))}
        </View>
        <IconButton name="search" color="#fff" onPress={() => router.push('/(tabs)/discover')} />
      </View>

      {unverified && (
        <Tap
          onPress={() => router.push('/(auth)/verify')}
          style={{ position: 'absolute', top: insets.top + 54, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.ochre, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 }}
        >
          <Feather name="shield" size={13} color="#14231E" />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: '#14231E' }}>Vérifie ton compte pour publier</Text>
        </Tap>
      )}
    </View>
  );
}
