import { Feather } from '@expo/vector-icons';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { appendFile, chatApi, errorMessage, usersApi } from '@/api';
import { Avatar, Button, IconButton, NameLine, Tap, Txt } from '@/components/ui';
import type { Message } from '@/data/types';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

export default function Chat() {
  const { colors } = useTheme();
  const s = useS();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const [text, setText] = useState('');
  const [pending, setPending] = useState<Message[]>([]);
  const listRef = useRef<FlatList>(null);

  // L'API renvoie les messages du plus récent au plus ancien ; on les remet dans l'ordre de lecture.
  const q = useInfiniteQuery({
    queryKey: ['conversation', id],
    queryFn: ({ pageParam }) => chatApi.messages(id, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.meta.next_cursor ?? undefined,
    refetchInterval: 5_000,
  });
  const conv = q.data?.pages[0]?.conversation;
  const u = conv?.with;
  const messages = useMemo(() => {
    const server = (q.data?.pages ?? []).flatMap((p) => p.data).slice().reverse();
    return [...server, ...pending];
  }, [q.data, pending]);

  const afterSend = () => {
    qc.invalidateQueries({ queryKey: ['conversation', id] });
    qc.invalidateQueries({ queryKey: ['conversations'] });
  };

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    const temp: Message = { id: `tmp-${Date.now()}`, fromMe: true, text: body, time: 'Envoi…' };
    setPending((p) => [...p, temp]);
    setText('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      await chatApi.send(id, body);
      await q.refetch();
      afterSend();
    } catch (e) {
      setText(body);
      Alert.alert('Message non envoyé', errorMessage(e));
    } finally {
      setPending((p) => p.filter((m) => m.id !== temp.id));
    }
  };

  const sendImage = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (picked.canceled) return;
    try {
      const form = new FormData();
      await appendFile(form, 'image', { uri: picked.assets[0].uri, name: picked.assets[0].fileName ?? undefined, mimeType: picked.assets[0].mimeType });
      await chatApi.sendImage(id, form);
      await q.refetch();
      afterSend();
    } catch (e) {
      Alert.alert('Photo non envoyée', errorMessage(e));
    }
  };

  const more = () => {
    if (!u) return;
    Alert.alert(u.name, undefined, [
      { text: 'Voir le profil', onPress: () => router.push(`/profile/${u.username}`) },
      { text: 'Signaler', onPress: () => router.push({ pathname: '/report', params: { type: 'user', id: u.id } }) },
      {
        text: 'Bloquer',
        style: 'destructive',
        onPress: () => usersApi.block(u.id).then(() => router.back(), (e) => Alert.alert('Action impossible', errorMessage(e))),
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  if (!conv || !u) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 30 }}>
        {q.isError ? (
          <>
            <Txt v="h2">Conversation introuvable</Txt>
            <Txt v="small" style={{ color: colors.muted, textAlign: 'center' }}>{errorMessage(q.error)}</Txt>
            <Button label="Retour" kind="outline" onPress={() => router.back()} />
          </>
        ) : (
          <ActivityIndicator color={colors.laterite} />
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.top, { paddingTop: insets.top + 4 }]}>
        <IconButton name="arrow-left" onPress={() => router.back()} />
        <Tap onPress={() => router.push(`/profile/${u.username}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }} scale={0.99}>
          <Avatar user={u} size={38} />
          <View style={{ flex: 1 }}>
            <NameLine user={u} />
            <Txt v="meta" numberOfLines={1}>@{u.username}{u.city ? ` · ${u.city}` : ''}</Txt>
          </View>
        </Tap>
        <IconButton name="more-vertical" onPress={more} />
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: space.lg, gap: 6 }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          <View style={{ alignItems: 'center', paddingVertical: 24, gap: 6 }}>
            {q.hasNextPage && (
              <Button label={q.isFetchingNextPage ? 'Chargement…' : 'Messages plus anciens'} kind="soft" size="sm" onPress={() => q.fetchNextPage()} />
            )}
            <Avatar user={u} size={72} />
            <Txt v="h2" style={{ marginTop: 6 }}>{u.name}</Txt>
            <Txt v="meta">{u.headline}</Txt>
            {conv.context && (
              <View style={s.context}>
                <Feather name="users" size={12} color={colors.ochreInk} />
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.ochreInk }}>{conv.context}</Text>
              </View>
            )}
          </View>
        }
        renderItem={({ item, index }) => {
          const prev = messages[index - 1];
          const next = messages[index + 1];
          const grouped = prev && prev.fromMe === item.fromMe;
          return (
            <View style={{ alignItems: item.fromMe ? 'flex-end' : 'flex-start', marginTop: grouped ? 0 : 8 }}>
              <View style={[s.bubble, item.fromMe ? s.mine : s.theirs, item.image ? { padding: 4 } : null]}>
                {item.image ? <Image source={item.image} style={{ width: 220, height: 220, borderRadius: 16 }} contentFit="cover" /> : null}
                {item.text ? (
                  <Text style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: item.fromMe ? colors.paper : colors.ink, padding: item.image ? 8 : 0 }}>{item.text}</Text>
                ) : null}
              </View>
              {!next || next.fromMe !== item.fromMe ? <Text style={s.time}>{item.time}</Text> : null}
            </View>
          );
        }}
      />

      <View style={[s.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <IconButton name="image" color={colors.inkSoft} onPress={sendImage} />
        <View style={s.inputWrap}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Écrire un message…"
            placeholderTextColor={colors.faint}
            multiline
            style={s.input}
          />
        </View>
        <Tap onPress={send} disabled={!text.trim()} style={[s.send, !text.trim() && { backgroundColor: colors.lineStrong }]} scale={0.9}>
          <Feather name="arrow-up" size={20} color={text.trim() ? colors.onAccent : colors.surface} />
        </Tap>
      </View>
    </KeyboardAvoidingView>
  );
}

const useS = makeStyles((colors) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, paddingBottom: 8, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  context: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.ochreSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, marginTop: 8 },
  bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  mine: { backgroundColor: colors.ink, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderBottomLeftRadius: 6 },
  time: { fontFamily: fonts.body, fontSize: 11, color: colors.faint, marginTop: 4, marginHorizontal: 6 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingHorizontal: space.sm, paddingTop: 8, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  inputWrap: { flex: 1, minHeight: 42, maxHeight: 120, borderRadius: 21, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, justifyContent: 'center', paddingHorizontal: 14 },
  input: { fontFamily: fonts.body, fontSize: 15, color: colors.ink, paddingVertical: 10 },
  send: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.laterite, alignItems: 'center', justifyContent: 'center' },
}));
