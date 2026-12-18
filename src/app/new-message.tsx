import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, TextInput, View } from 'react-native';
import { chatApi, discoverApi, errorMessage, usersApi } from '@/api';
import { Avatar, NameLine, Tap, TopBar, Txt } from '@/components/ui';
import type { UserSummary } from '@/data/types';
import { useMe } from '@/store/app-store';
import { fonts, radius, space, useTheme } from '@/theme';

/** Nouveau message : choisir un artiste (récents, abonnements, ou recherche) et ouvrir la conversation. */
export default function NewMessage() {
  const { colors } = useTheme();
  const me = useMe();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const convs = useQuery({ queryKey: ['conversations'], queryFn: chatApi.list });
  const following = useQuery({ queryKey: ['following', me.username], queryFn: () => usersApi.following(me.username) });
  const search = useQuery({ queryKey: ['search', 'people', term], queryFn: () => discoverApi.searchAll({ q: term }), enabled: term.length > 1 });

  const recent = (convs.data?.data ?? []).map((c) => c.with).filter(Boolean) as UserSummary[];
  const seen = new Set(recent.map((u) => u.id));
  const followed = (following.data?.data ?? []).filter((u) => !seen.has(u.id));
  const found = [...(search.data?.talents ?? []), ...(search.data?.companies ?? [])].filter((u) => u.id !== me.id);

  const open = async (u: UserSummary) => {
    setOpening(u.id);
    try {
      const conv = await chatApi.open(u.id);
      router.replace(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Conversation impossible', errorMessage(e));
      setOpening(null);
    }
  };

  const Row = ({ u }: { u: UserSummary }) => (
    <Tap onPress={() => open(u)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
      <Avatar user={u} size={46} />
      <View style={{ flex: 1 }}>
        <NameLine user={u} />
        <Txt v="meta" numberOfLines={1}>{u.headline || `@${u.username}`}</Txt>
      </View>
      {opening === u.id ? <ActivityIndicator color={colors.laterite} /> : <Feather name="send" size={18} color={colors.laterite} />}
    </Tap>
  );

  const Section = ({ title, list }: { title: string; list: UserSummary[] }) =>
    list.length ? (
      <View style={{ marginBottom: 18 }}>
        <Txt v="label" style={{ marginBottom: 4 }}>{title}</Txt>
        {list.map((u) => (
          <Row key={u.id} u={u} />
        ))}
      </View>
    ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Contacter un artiste" />
      <View style={{ paddingHorizontal: space.xl, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.sunken }}>
          <Feather name="search" size={16} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            autoFocus
            placeholder="Nom, @utilisateur, discipline…"
            placeholderTextColor={colors.faint}
            style={{ flex: 1, height: '100%', fontFamily: fonts.body, fontSize: 15, color: colors.ink }}
          />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {term.length > 1 ? (
          <>
            {search.isFetching && <ActivityIndicator style={{ margin: 20 }} color={colors.laterite} />}
            {!search.isFetching && !found.length && <Txt v="small" style={{ color: colors.muted, textAlign: 'center', padding: 30 }}>Aucun artiste trouvé.</Txt>}
            <Section title="Résultats" list={found} />
          </>
        ) : (
          <>
            {(convs.isLoading || following.isLoading) && <ActivityIndicator style={{ margin: 20 }} color={colors.laterite} />}
            <Section title="Conversations récentes" list={recent} />
            <Section title="Tes abonnements" list={followed} />
            {!convs.isLoading && !following.isLoading && !recent.length && !followed.length && (
              <Txt v="small" style={{ color: colors.muted, textAlign: 'center', padding: 30 }}>Cherche un artiste par son nom pour lui écrire.</Txt>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
