import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import type { UserSummary } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, radius, useTheme } from '@/theme';
import { Avatar, NameLine, Tap, Txt } from './ui';

export function TalentCard({ user, width = 158 }: { user: UserSummary; width?: number }) {
  const { colors } = useTheme();
  const { isFollowing, toggleFollow } = useApp();
  const on = isFollowing(user);
  return (
    <Tap
      onPress={() => router.push(`/profile/${user.username}`)}
      style={{ width, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}
    >
      <Image source={user.cover ?? undefined} style={{ height: 58, backgroundColor: colors.sunken }} contentFit="cover" />
      <View style={{ paddingHorizontal: 12, paddingBottom: 12, marginTop: -22 }}>
        <View style={{ borderRadius: 30, borderWidth: 3, borderColor: colors.surface, alignSelf: 'flex-start' }}>
          <Avatar user={user} size={44} />
        </View>
        <View style={{ marginTop: 8 }}>
          <NameLine user={user} size={14} />
        </View>
        <Txt v="meta" numberOfLines={2} style={{ marginTop: 2, minHeight: 34 }}>
          {user.headline}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
          <Feather name="map-pin" size={11} color={colors.faint} />
          <Text style={{ fontFamily: fonts.body, fontSize: 11.5, color: colors.faint }}>{user.city}</Text>
        </View>
        <Tap
          onPress={() => toggleFollow(user)}
          style={{
            marginTop: 12,
            height: 34,
            borderRadius: radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: on ? 'transparent' : colors.ink,
            borderWidth: 1.5,
            borderColor: on ? colors.lineStrong : colors.ink,
          }}
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: on ? colors.inkSoft : colors.paper }}>{on ? 'Abonné·e' : 'Suivre'}</Text>
        </Tap>
      </View>
    </Tap>
  );
}
