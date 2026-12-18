import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';
import { errorMessage, meApi, usersApi } from '@/api';
import { Avatar, Button, NameLine, TopBar, Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

export default function Blocked() {
  const { colors } = useTheme();
  const q = useQuery({ queryKey: ['blocked'], queryFn: meApi.blocked });

  const unblock = (id: string) => usersApi.unblock(id).then(() => q.refetch(), (e) => Alert.alert('Action impossible', errorMessage(e)));

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Comptes bloqués" />
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: 14 }}>
        {q.isLoading && <ActivityIndicator color={colors.laterite} />}
        {!q.isLoading && !q.data?.length && (
          <Txt v="small" style={{ color: colors.muted, textAlign: 'center', padding: 30 }}>
            Tu n’as bloqué personne. Les comptes bloqués ne peuvent ni voir ton profil ni t’écrire.
          </Txt>
        )}
        {q.data?.map((u) => (
          <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar user={u} size={44} />
            <View style={{ flex: 1 }}>
              <NameLine user={u} />
              <Txt v="meta">@{u.username}</Txt>
            </View>
            <Button label="Débloquer" kind="outline" size="sm" onPress={() => unblock(u.id)} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
