import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage, postsApi } from '@/api';
import { PostCard } from '@/components/PostCard';
import { Avatar, Button, IconButton, Tap, TopBar, Txt } from '@/components/ui';
import type { Comment } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

export default function PostDetail() {
  const { colors } = useTheme();
  const s = useS();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { me } = useApp();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const postQ = useQuery({ queryKey: ['post', id], queryFn: () => postsApi.get(id) });
  const commentsQ = useQuery({ queryKey: ['comments', id], queryFn: () => postsApi.comments(id) });
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const post = postQ.data;
  const list = commentsQ.data?.data ?? [];
  const count = list.reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0);

  if (!post)
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper }}>
        <TopBar title="Publication" />
        {postQ.isError ? (
          <Txt v="h2" style={{ textAlign: 'center', marginTop: 60 }}>Publication introuvable</Txt>
        ) : (
          <ActivityIndicator style={{ marginTop: 60 }} color={colors.laterite} />
        )}
      </View>
    );

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      await postsApi.addComment(post.id, body, replyTo?.id);
      setText('');
      setReplyTo(null);
      await commentsQ.refetch();
      qc.invalidateQueries({ queryKey: ['post', id] });
    } catch (e) {
      Alert.alert('Commentaire non publié', errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const remove = (c: Comment) =>
    Alert.alert('Supprimer ce commentaire ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => postsApi.removeComment(c.id).then(() => commentsQ.refetch(), (e) => Alert.alert('Action impossible', errorMessage(e))),
      },
    ]);

  const postMenu = () =>
    post.isMine
      ? Alert.alert('Ma publication', undefined, [
          {
            text: 'Supprimer',
            style: 'destructive',
            onPress: () =>
              postsApi.remove(post.id).then(
                () => {
                  qc.invalidateQueries({ queryKey: ['feed'] });
                  qc.invalidateQueries({ queryKey: ['userPosts'] });
                  router.back();
                },
                (e) => Alert.alert('Suppression impossible', errorMessage(e)),
              ),
          },
          { text: 'Annuler', style: 'cancel' },
        ])
      : router.push({ pathname: '/report', params: { type: 'post', id: post.id } });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title="Publication" right={<IconButton name={post.isMine ? 'more-horizontal' : 'flag'} size={18} color={colors.muted} onPress={postMenu} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <PostCard post={post} detailed />
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.xl }}>
          <Txt v="h2" style={{ marginBottom: 14 }}>Commentaires <Text style={{ color: colors.faint }}>{count}</Text></Txt>
          {commentsQ.isLoading && <ActivityIndicator color={colors.laterite} />}
          {!commentsQ.isLoading && list.length === 0 && <Txt v="small" style={{ color: colors.muted }}>Lance la discussion.</Txt>}
          {list.map((c) => (
            <View key={c.id}>
              <CommentRow c={c} onReply={() => setReplyTo(c)} onRemove={c.isMine || post.isMine ? () => remove(c) : undefined} />
              {c.replies?.map((r) => (
                <View key={r.id} style={{ marginLeft: 46 }}>
                  <CommentRow c={r} small onReply={() => setReplyTo(c)} onRemove={r.isMine || post.isMine ? () => remove(r) : undefined} />
                </View>
              ))}
            </View>
          ))}
          {commentsQ.data?.meta.next_cursor && <Button label="Plus de commentaires" kind="soft" size="sm" onPress={() => commentsQ.refetch()} />}
        </View>
      </ScrollView>

      <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {replyTo && (
          <View style={s.replying}>
            <Txt v="meta" style={{ flex: 1 }}>Réponse à <Text style={{ fontFamily: fonts.bodyBold }}>{replyTo.author?.name}</Text></Txt>
            <Tap onPress={() => setReplyTo(null)}><Txt v="meta">Annuler</Txt></Tap>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {me && <Avatar user={me} size={34} />}
          <TextInput value={text} onChangeText={setText} placeholder="Ajouter un commentaire…" placeholderTextColor={colors.faint} style={s.input} />
          <Tap onPress={send} disabled={!text.trim() || sending} hitSlop={8}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14.5, color: text.trim() && !sending ? colors.laterite : colors.faint }}>Publier</Text>
          </Tap>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function CommentRow({ c, onReply, onRemove, small }: { c: Comment; onReply?: () => void; onRemove?: () => void; small?: boolean }) {
  const { colors } = useTheme();
  const s = useS();
  const u = c.author!;
  const [liked, setLiked] = useState(!!c.liked);
  const [likes, setLikes] = useState(c.likes);
  const toggle = () => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    (next ? postsApi.likeComment(c.id) : postsApi.unlikeComment(c.id))
      .then((r) => setLikes(r.likes))
      .catch(() => {
        setLiked(!next);
        setLikes(c.likes);
      });
  };
  return (
    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 18 }}>
      <Avatar user={u} size={small ? 28 : 34} onPress={() => router.push(`/profile/${u.username}`)} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.ink }}>
          {u.name} <Text style={{ fontFamily: fonts.body, color: colors.faint }}>· {c.time}</Text>
        </Text>
        <Txt v="body" style={{ fontSize: 14.5, lineHeight: 20, marginTop: 2, color: colors.ink }}>{c.text}</Txt>
        <View style={{ flexDirection: 'row', gap: 18, marginTop: 6 }}>
          {onReply && (
            <Tap onPress={onReply}>
              <Text style={s.cAction}>Répondre</Text>
            </Tap>
          )}
          {onRemove ? (
            <Tap onPress={onRemove}>
              <Text style={s.cAction}>Supprimer</Text>
            </Tap>
          ) : (
            <Tap onPress={() => router.push({ pathname: '/report', params: { type: 'comment', id: c.id } })}>
              <Text style={s.cAction}>Signaler</Text>
            </Tap>
          )}
        </View>
      </View>
      <Tap onPress={toggle} style={{ alignItems: 'center', paddingTop: 4 }}>
        <MaterialCommunityIcons name={liked ? 'heart' : 'heart-outline'} size={16} color={liked ? colors.laterite : colors.faint} />
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.faint }}>{likes}</Text>
      </Tap>
    </View>
  );
}

const useS = makeStyles((colors) => ({
  composer: { paddingHorizontal: space.lg, paddingTop: 10, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, gap: 8 },
  replying: { flexDirection: 'row', backgroundColor: colors.sunken, padding: 8, paddingHorizontal: 12, borderRadius: radius.sm },
  input: { flex: 1, height: 40, fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  cAction: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.muted },
}));
