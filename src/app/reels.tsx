import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedApi, postsApi } from '@/api';
import { ImmersiveFeed } from '@/components/Immersive';
import { IconButton } from '@/components/ui';
import { fonts } from '@/theme';

/** Flux vidéo plein écran : la vidéo ouverte d'abord, puis les vidéos « Pour toi ». */
export default function Reels() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { start } = useLocalSearchParams<{ start?: string }>();
  const startQ = useQuery({ queryKey: ['post', start], queryFn: () => postsApi.get(start!), enabled: !!start });
  const feed = useInfiniteQuery({
    queryKey: ['feed', 'videos'],
    queryFn: ({ pageParam }) => feedApi.videos(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.meta.nextPage ?? undefined,
  });
  const videos = useMemo(() => {
    const list = (feed.data?.pages ?? []).flatMap((p) => p.data);
    const first = startQ.data && startQ.data.kind === 'video' ? [startQ.data] : [];
    const seen = new Set<string>();
    return [...first, ...list].filter((v) => v.author && (seen.has(v.id) ? false : (seen.add(v.id), true)));
  }, [feed.data, startQ.data]);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <ImmersiveFeed
        posts={videos}
        height={height}
        bottomSpace={insets.bottom}
        loading={feed.isLoading || startQ.isLoading}
        footerLoading={feed.isFetchingNextPage}
        onEndReached={() => {
          if (feed.hasNextPage && !feed.isFetchingNextPage) feed.fetchNextPage();
        }}
        empty={<Text style={{ color: '#fff', fontFamily: fonts.bodySemi }}>Aucune vidéo pour l’instant.</Text>}
      />
      <View style={{ position: 'absolute', top: insets.top + 4, left: 8, right: 8, flexDirection: 'row', alignItems: 'center' }} pointerEvents="box-none">
        <IconButton name="arrow-left" color="#fff" onPress={() => router.back()} />
        <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontFamily: fonts.bodyHeavy, fontSize: 16, marginRight: 40 }}>Vidéos</Text>
      </View>
    </View>
  );
}
