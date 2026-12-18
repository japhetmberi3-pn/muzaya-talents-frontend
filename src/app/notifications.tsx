import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Avatar, Button, Chip, IconButton, TopBar, Tap, Txt } from '@/components/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '@/api';
import { useApp } from '@/store/app-store';
import type { AppNotification, NotificationKind } from '@/data/types';
import { fonts, makeStyles, space, useTheme, type Palette } from '@/theme';

const ICON: Record<NotificationKind, { name: keyof typeof Feather.glyphMap; bg: keyof Palette }> = {
  follow: { name: 'user-plus', bg: 'river' },
  like: { name: 'heart', bg: 'laterite' },
  comment: { name: 'message-circle', bg: 'forest' },
  reply: { name: 'corner-down-right', bg: 'forest' },
  mention: { name: 'at-sign', bg: 'ink' },
  collab: { name: 'users', bg: 'ochre' },
  message: { name: 'mail', bg: 'river' },
  admin: { name: 'shield', bg: 'inkSoft' },
};

const GROUPS: { key: AppNotification['group']; label: string }[] = [
  { key: 'today', label: 'Aujourd’hui' },
  { key: 'week', label: 'Cette semaine' },
  { key: 'earlier', label: 'Plus tôt' },
];

export default function Notifications() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [filter, setFilter] = useState(0);
  const key = (['all', 'mentions', 'collabs'] as const)[filter];
  const q = useQuery({ queryKey: ['notifications', key], queryFn: () => notificationsApi.list(key) });
  const list = q.data?.data ?? [];

  // Ouvrir l'écran marque tout comme lu (le point reste affiché pendant cette visite).
  useEffect(() => {
    if (!q.data?.meta.unread) return;
    notificationsApi.readAll().then(() => qc.invalidateQueries({ queryKey: ['notifications', 'unread'] }));
  }, [q.data?.meta.unread, qc]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Notifications" right={<IconButton name="sliders" size={18} onPress={() => router.push('/settings')} />} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl, paddingVertical: 8 }}>
        {['Tout', 'Mentions & commentaires', 'Collaborations'].map((f, i) => (
          <Chip key={f} label={f} active={filter === i} onPress={() => setFilter(i)} />
        ))}
      </ScrollView>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={colors.laterite} colors={[colors.laterite]} />}
      >
        {q.isLoading && <ActivityIndicator style={{ margin: 40 }} color={colors.laterite} />}
        {!q.isLoading && list.length === 0 && (
          <Txt v="small" style={{ textAlign: 'center', padding: 40, color: colors.muted }}>Rien de neuf pour le moment.</Txt>
        )}
        {GROUPS.map((g) => {
          const items = list.filter((n) => n.group === g.key);
          if (!items.length) return null;
          return (
            <View key={g.key} style={{ marginTop: 14 }}>
              <Txt v="label" style={{ paddingHorizontal: space.xl, marginBottom: 4 }}>{g.label}</Txt>
              {items.map((n) => (
                <Row key={n.id} n={n} />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Row({ n }: { n: AppNotification }) {
  const { colors } = useTheme();
  const s = useS();
  const { isFollowing, toggleFollow } = useApp();
  const actors = n.actors ?? [];
  const first = actors[0];
  const ic = ICON[n.kind] ?? ICON.admin;
  const open = () =>
    n.conversationId
      ? router.push(`/chat/${n.conversationId}`)
      : n.postId
        ? router.push(`/post/${n.postId}`)
        : first
          ? router.push(`/profile/${first.username}`)
          : undefined;
  const followed = first ? isFollowing({ id: first.id }) : false;
  return (
    <Tap onPress={open} scale={0.99} style={[s.row, !n.read && { backgroundColor: colors.surface }]}>
      <View>
        {first ? (
          <Avatar user={first} size={46} />
        ) : (
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.sunken, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="shield" size={20} color={colors.inkSoft} />
          </View>
        )}
        <View style={[s.kind, { backgroundColor: colors[ic.bg] }]}>
          <Feather name={ic.name} size={10} color={colors.paper} />
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.inkSoft }}>
          {first && <Text style={{ fontFamily: fonts.bodyBold, color: colors.ink }}>{first.name}</Text>}
          {actors.length > 1 && <Text style={{ fontFamily: fonts.bodyBold, color: colors.ink }}>, {actors[1].name.split(' ')[0]}</Text>} {n.text}
        </Text>
        <Txt v="meta" style={{ marginTop: 3 }}>{n.time}</Txt>
        {n.kind === 'collab' && n.conversationId && (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Button label="Ouvrir la conversation" size="sm" onPress={() => router.push(`/chat/${n.conversationId}`)} />
          </View>
        )}
      </View>
      {n.kind === 'follow' && first && (
        <Button label={followed ? 'Suivi' : 'Suivre'} kind={followed ? 'soft' : 'outline'} size="sm" onPress={() => toggleFollow({ id: first.id })} />
      )}
      {!n.read && <View style={s.unread} />}
    </Tap>
  );
}

const useS = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: space.xl, paddingVertical: 14 },
  kind: { position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.paper },
  unread: { position: 'absolute', left: 8, top: 34, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.laterite },
}));
