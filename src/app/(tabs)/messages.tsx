import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Chip, IconButton, NameLine, Tap, Txt } from '@/components/ui';
import { chatApi, errorMessage } from '@/api';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

const FILTERS = ['Toutes', 'Non lues', 'Collaborations', 'Entreprises'];

export default function Messages() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useS();
  const [filter, setFilter] = useState(0);
  const [q, setQ] = useState('');
  const convs = useQuery({ queryKey: ['conversations'], queryFn: chatApi.list, refetchInterval: 15_000 });
  const conversations = (convs.data?.data ?? []).filter((c) => c.with);

  const list = conversations
    .filter((c) => {
      const u = c.with!;
      if (q && !u.name.toLowerCase().includes(q.toLowerCase())) return false;
      if (filter === 1) return c.unread > 0;
      if (filter === 2) return !!c.context;
      if (filter === 3) return u.type === 'company';
      return true;
    });

  const recent = conversations.slice(0, 6).map((c) => c.with!);

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt v="display">Messages</Txt>
          <IconButton name="edit" bg={colors.sunken} onPress={() => router.push('/new-message')} />
        </View>
        <View style={s.search}>
          <Feather name="search" size={16} color={colors.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Rechercher une conversation" placeholderTextColor={colors.faint} style={s.searchInput} />
        </View>
      </View>

      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        refreshControl={<RefreshControl refreshing={convs.isRefetching} onRefresh={() => void convs.refetch()} tintColor={colors.laterite} colors={[colors.laterite]} />}
        ListHeaderComponent={
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingHorizontal: space.xl, paddingVertical: 14 }}>
              {recent.map((u) => (
                <Tap key={u.id} onPress={() => router.push(`/profile/${u.username}`)} style={{ alignItems: 'center', width: 58 }}>
                  <Avatar user={u} size={52} />
                  <Text numberOfLines={1} style={{ fontFamily: fonts.bodySemi, fontSize: 11.5, color: colors.inkSoft, marginTop: 6 }}>
                    {u.name.split(' ')[0]}
                  </Text>
                </Tap>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl, paddingBottom: 8 }}>
              {FILTERS.map((f, i) => (
                <Chip key={f} label={f} active={filter === i} onPress={() => setFilter(i)} />
              ))}
            </ScrollView>
          </>
        }
        ListEmptyComponent={
          convs.isLoading ? (
            <ActivityIndicator style={{ margin: 40 }} color={colors.laterite} />
          ) : (
            <Txt v="small" style={{ textAlign: 'center', padding: 40, color: colors.muted }}>
              {convs.isError ? errorMessage(convs.error) : 'Aucune conversation. Écris à un talent depuis son profil.'}
            </Txt>
          )
        }
        renderItem={({ item }) => {
          const u = item.with!;
          const last = item.lastMessage;
          const unread = item.unread > 0;
          return (
            <Tap onPress={() => router.push(`/chat/${item.id}`)} style={s.row} scale={0.99}>
              <Avatar user={u} size={52} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <NameLine user={u} />
                  </View>
                  <Text style={{ fontFamily: unread ? fonts.bodyBold : fonts.body, fontSize: 12, color: unread ? colors.laterite : colors.faint }}>{item.lastTime}</Text>
                </View>
                {item.context && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Feather name="users" size={11} color={colors.ochreInk} />
                    <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11.5, color: colors.ochreInk }}>{item.context}</Text>
                  </View>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, fontFamily: unread ? fonts.bodyBold : fonts.body, fontSize: 14, color: unread ? colors.ink : colors.muted }}
                  >
                    {last?.fromMe ? 'Vous : ' : ''}
                    {last ? last.text ?? 'Photo' : ''}
                  </Text>
                  {unread && (
                    <View style={s.unread}>
                      <Text style={{ fontFamily: fonts.bodyHeavy, fontSize: 11, color: colors.onAccent }}>{item.unread}</Text>
                    </View>
                  )}
                </View>
              </View>
            </Tap>
          );
        }}
      />
    </View>
  );
}

const useS = makeStyles((colors) => ({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.sunken, marginTop: 14 },
  searchInput: { flex: 1, height: '100%', fontFamily: fonts.body, fontSize: 14.5, color: colors.ink },
  onlineDot: { position: 'absolute', top: 38, right: 3, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.online, borderWidth: 2.5, borderColor: colors.paper },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: space.xl, paddingVertical: 12 },
  unread: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: colors.laterite, alignItems: 'center', justifyContent: 'center' },
}));
