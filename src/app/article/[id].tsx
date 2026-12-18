import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { postsApi } from '@/api';
import { useCategories } from '@/api/hooks';
import { Actions } from '@/components/PostCard';
import { Avatar, Button, IconButton, NameLine, TopBar, Txt } from '@/components/ui';
import { categoryById } from '@/data/categories';
import { useApp } from '@/store/app-store';
import { fonts, radius, space, useTheme } from '@/theme';

export default function Article() {
  const { colors } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { isFollowing, toggleFollow, meId } = useApp();
  const categories = useCategories();
  const q = useQuery({ queryKey: ['post', id], queryFn: () => postsApi.get(id) });
  const post = q.data;
  if (!post)
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <TopBar title="Article" />
        {q.isError ? <Txt v="h2" style={{ textAlign: 'center', marginTop: 60 }}>Article introuvable</Txt> : <ActivityIndicator style={{ marginTop: 60 }} color={colors.laterite} />}
      </View>
    );
  const a = post.author!;
  const cat = categoryById(post.category, categories);
  const followed = isFollowing(a);
  const paragraphs = post.body ?? [post.text];

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar right={<IconButton name="flag" size={18} onPress={() => router.push({ pathname: '/report', params: { type: 'post', id: post.id } })} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.md }}>
          <Txt v="label" style={{ color: colors[cat.tint] }}>{cat.label ? `${cat.label} · ` : ''}Lecture {post.readTime}</Txt>
          <Txt v="display" style={{ fontSize: 32, lineHeight: 37, marginTop: 12 }}>{post.title}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line }}>
            <Avatar user={a} size={40} onPress={() => router.push(`/profile/${a.username}`)} />
            <View style={{ flex: 1 }}>
              <NameLine user={a} />
              <Txt v="meta">Publié {post.time.toLowerCase()} · {a.city}</Txt>
            </View>
            {a.id !== meId && <Button label={followed ? 'Suivi' : 'Suivre'} kind={followed ? 'outline' : 'ink'} size="sm" onPress={() => toggleFollow(a)} />}
          </View>
        </View>

        {post.media?.[0] && <Image source={post.media[0]} style={{ height: 230, marginTop: 20, marginHorizontal: space.md, borderRadius: radius.lg }} contentFit="cover" transition={250} />}

        <View style={{ paddingHorizontal: space.xl, paddingTop: 22, gap: 18 }}>
          {paragraphs.map((p: string, i: number) =>
            i === 0 ? (
              <Text key={i} style={{ fontFamily: fonts.displayItalic, fontSize: 20, lineHeight: 29, color: colors.ink }}>{p}</Text>
            ) : (
              <Text key={i} style={{ fontFamily: fonts.bodyRegular, fontSize: 17, lineHeight: 28, color: colors.inkSoft }}>{p}</Text>
            ),
          )}
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: colors.river }}>{post.hashtags.map((h: string) => `#${h}`).join('  ')}</Text>
        </View>
        <View style={{ marginTop: 16, borderTopWidth: 1, borderColor: colors.line }}>
          <Actions post={post} onComment={() => router.push(`/post/${post.id}`)} />
        </View>
      </ScrollView>
    </View>
  );
}
