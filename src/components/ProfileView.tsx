import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { chatApi, errorMessage, usersApi } from '@/api';
import { useCategories } from '@/api/hooks';
import { categoryById } from '@/data/categories';
import type { Me, Post, User } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';
import { Avatar, AvatarStack, Button, compact, IconButton, Tap, Txt, Underline, Verified } from './ui';

const W = Dimensions.get('window').width;
const TILE = (W - 4) / 3;

/** Profil chargé depuis l'API (le mien vient de la session, toujours à jour). */
export function ProfileView({ username, isMe }: { username: string; isMe?: boolean }) {
  const { colors } = useTheme();
  const { me } = useApp();
  const q = useQuery({ queryKey: ['user', username], queryFn: () => usersApi.show(username), enabled: !isMe });
  const user: User | undefined = isMe ? (me as User) : q.data;

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 30 }}>
        {q.isError ? (
          <>
            <Feather name="user-x" size={30} color={colors.faint} />
            <Txt v="h2">Profil introuvable</Txt>
            <Txt v="small" style={{ color: colors.muted, textAlign: 'center' }}>{errorMessage(q.error, 'Ce compte n’existe pas ou n’est plus disponible.')}</Txt>
            <Button label="Retour" kind="outline" onPress={() => router.back()} />
          </>
        ) : (
          <ActivityIndicator color={colors.laterite} />
        )}
      </View>
    );
  }
  return <ProfileContent user={user} isMe={!!isMe} onRefresh={isMe ? undefined : () => q.refetch()} />;
}

function ProfileContent({ user, isMe, onRefresh }: { user: User; isMe: boolean; onRefresh?: () => void }) {
  const { colors } = useTheme();
  const s = useS();
  const insets = useSafeAreaInsets();
  const { isFollowing: followingFor, toggleFollow, refreshMe } = useApp();
  const [tab, setTab] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const postsQ = useQuery({ queryKey: ['userPosts', user.username], queryFn: () => usersApi.posts(user.username) });
  const projectsQ = useQuery({ queryKey: ['userProjects', user.username], queryFn: () => usersApi.projects(user.username) });
  const mine = postsQ.data?.data ?? [];
  const projects = projectsQ.data?.data ?? [];
  const isFollowing = followingFor(user);
  const followersShown = user.followers + (isFollowing === !!user.isFollowing ? 0 : isFollowing ? 1 : -1);
  const cat = categoryById(user.category, useCategories());

  const startChat = async () => {
    try {
      const conv = await chatApi.open(user.id);
      router.push(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Conversation impossible', errorMessage(e));
    }
  };

  const more = () => {
    if (isMe) return router.push('/settings');
    Alert.alert(user.name, undefined, [
      { text: 'Signaler ce compte', onPress: () => router.push({ pathname: '/report', params: { type: 'user', id: user.id } }) },
      {
        text: 'Bloquer',
        style: 'destructive',
        onPress: () =>
          usersApi.block(user.id).then(
            () => router.back(),
            (e) => Alert.alert('Action impossible', errorMessage(e)),
          ),
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([isMe ? refreshMe() : onRefresh?.(), postsQ.refetch()]).catch(() => undefined);
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ paddingBottom: 60 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.laterite} colors={[colors.laterite]} />}
    >
      {/* Couverture */}
      <View style={{ height: 190 + insets.top }}>
        <Image source={user.cover ?? undefined} style={[StyleSheet.absoluteFill, { backgroundColor: colors.sunken }]} contentFit="cover" transition={250} />
        <LinearGradient colors={['rgba(16,14,10,0.45)', 'rgba(16,14,10,0)']} style={{ height: 110 }} />
        <View style={[s.coverBar, { top: insets.top + 4 }]}>
          {isMe ? <View /> : <IconButton name="arrow-left" color={colors.onMedia} bg="rgba(16,14,10,0.35)" onPress={() => router.back()} />}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton
              name="share"
              color={colors.onMedia}
              bg="rgba(16,14,10,0.35)"
              size={18}
              onPress={() => Share.share({ message: `Découvre le profil de ${user.name} sur Muzaya Talents : @${user.username}` })}
            />
            <IconButton
              name={isMe ? 'settings' : 'more-horizontal'}
              color={colors.onMedia}
              bg="rgba(16,14,10,0.35)"
              size={18}
              onPress={more}
            />
          </View>
        </View>
      </View>

      {/* Identité */}
      <View style={{ paddingHorizontal: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: -44 }}>
          <View style={{ borderRadius: user.type === 'company' ? 26 : 50, borderWidth: 4, borderColor: colors.paper }}>
            <Avatar user={user} size={88} />
          </View>
          {user.openToCollab && (
            <View style={s.openBadge}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.online }} />
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.forest }}>Ouvert aux collaborations</Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <Txt v="h1" style={{ flexShrink: 1 }}>{user.name}</Txt>
          {user.verified && <Verified size={18} />}
        </View>
        <Txt v="meta" style={{ marginTop: 2 }}>
          @{user.username}
          {user.type === 'company' ? ' · Structure' : ''}
        </Txt>
        <Txt v="body" style={{ marginTop: 10, color: colors.ink, fontFamily: fonts.bodySemi }}>{user.headline}</Txt>
        <Txt v="body" style={{ marginTop: 6 }}>{user.bio}</Txt>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 }}>
          {!!user.city && <Meta icon="map-pin" text={`${user.city}, ${user.country}`} />}
          {!!cat.label && <Meta icon={cat.icon as keyof typeof Feather.glyphMap} text={cat.label} />}
          {user.links?.[0] && <Meta icon="link-2" text={user.links[0].label} accent onPress={() => Linking.openURL(user.links[0].url)} />}
        </View>

        {/* Chiffres */}
        <View style={s.stats}>
          <Stat n={user.postsCount ?? mine.length} label="publications" />
          <View style={s.statSep} />
          <Stat n={followersShown} label="abonnés" />
          <View style={s.statSep} />
          <Stat n={user.following} label="abonnements" />
        </View>

        {/* Actions */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          {isMe ? (
            <>
              <Button label="Modifier le profil" kind="ink" style={{ flex: 1 }} onPress={() => router.push('/edit-profile')} />
              <Button label="Statistiques" kind="outline" icon="bar-chart-2" onPress={() => {}} />
            </>
          ) : (
            <>
              <Button label={isFollowing ? 'Abonné·e' : 'Suivre'} kind={isFollowing ? 'outline' : 'ink'} icon={isFollowing ? 'check' : 'plus'} style={{ flex: 1 }} onPress={() => toggleFollow(user)} />
              <Button label="Contacter" kind="outline" icon="send" style={{ flex: 1 }} onPress={startChat} />
            </>
          )}
        </View>

        {isMe && (user as Me).avatar !== undefined && <Completion me={user as Me} projects={projects.length || (mine.some((p) => p.kind === 'project') ? 1 : 0)} />}
      </View>

      <Underline items={['Projets', 'Publications', 'À propos']} value={tab} onChange={setTab} style={{ marginTop: 24, borderBottomWidth: 1, borderColor: colors.line }} />

      {tab === 1 && (postsQ.isLoading ? <ActivityIndicator style={{ margin: 30 }} color={colors.laterite} /> : <Grid posts={mine} />)}
      {tab === 0 && (
        <View style={{ padding: space.xl, gap: 18 }}>
          {projectsQ.isLoading && <ActivityIndicator color={colors.laterite} />}
          {!projectsQ.isLoading && projects.length === 0 && (
            <View style={{ alignItems: 'center', gap: 12, padding: 20 }}>
              <Txt v="small" style={{ color: colors.muted, textAlign: 'center' }}>
                {isMe ? 'Présente ton premier projet : un album, une expo, un spectacle, un film…' : 'Aucun projet présenté pour l’instant.'}
              </Txt>
              {isMe ? (
                <Button label="Présenter un projet" icon="plus" size="sm" onPress={() => router.push('/compose/project')} />
              ) : (
                <Button label={`Contacter ${user.name.split(' ')[0]}`} kind="outline" icon="send" size="sm" onPress={startChat} />
              )}
            </View>
          )}
          {projects.map((p) => (
            <ProjectCard key={p.id} post={p} />
          ))}
        </View>
      )}
      {tab === 2 && <About user={user} />}
    </ScrollView>
  );
}

const Meta = ({ icon, text, accent, onPress }: { icon: keyof typeof Feather.glyphMap; text: string; accent?: boolean; onPress?: () => void }) => {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }} onTouchEnd={onPress}>
      <Feather name={icon} size={13} color={accent ? colors.river : colors.muted} />
      <Text style={{ fontFamily: accent ? fonts.bodySemi : fonts.body, fontSize: 13, color: accent ? colors.river : colors.muted }}>{text}</Text>
    </View>
  );
};

const Stat = ({ n, label }: { n: number; label: string }) => {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink, letterSpacing: -0.4 }}>{compact(n)}</Text>
      <Txt v="meta">{label}</Txt>
    </View>
  );
};

function Completion({ me, projects }: { me: Me; projects: number }) {
  const { colors } = useTheme();
  const s = useS();
  const steps = [
    { label: 'Photo de profil', done: !!me.avatar },
    { label: 'Biographie', done: !!me.bio },
    { label: '3 compétences', done: (me.skills?.length ?? 0) >= 3 },
    { label: 'Un projet', done: projects > 0 },
    { label: 'Expérience', done: (me.experiences?.length ?? 0) > 0 },
  ];
  const done = steps.filter((x) => x.done).length;
  const pct = Math.round((done / steps.length) * 100);
  return (
    <View style={s.completion}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt v="h3">Profil complété à {pct} %</Txt>
        <Txt v="meta">{done}/{steps.length}</Txt>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct}%` }]} />
      </View>
      <Txt v="small" style={{ color: colors.muted }}>Un profil complet inspire confiance et ressort mieux dans la recherche.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {steps
          .filter((x) => !x.done)
          .map((x) => (
            <Tap key={x.label} onPress={() => router.push(x.label === 'Un projet' ? '/compose/project' : '/edit-profile')} style={s.todo}>
              <Feather name="plus" size={12} color={colors.laterite} />
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.laterite }}>{x.label}</Text>
            </Tap>
          ))}
      </View>
    </View>
  );
}

function Grid({ posts }: { posts: Post[] }) {
  const { colors } = useTheme();
  if (posts.length === 0) return <Txt v="small" style={{ color: colors.muted, textAlign: 'center', padding: 40 }}>Aucune publication.</Txt>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2, paddingTop: 2 }}>
      {posts.map((p) => {
        const open = () =>
          p.kind === 'video' ? router.push({ pathname: '/reels', params: { start: p.id } }) : p.kind === 'article' ? router.push(`/article/${p.id}`) : router.push(`/post/${p.id}`);
        return (
          <Tap key={p.id} onPress={open} scale={0.98} style={{ width: TILE, height: TILE * 1.25, backgroundColor: colors.sunken }}>
            {p.media?.[0] ? (
              <Image source={p.media[0]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            ) : (
              <View style={[StyleSheet.absoluteFill, { padding: 10, justifyContent: 'space-between', backgroundColor: p.kind === 'collab' ? colors.ochreSoft : colors.surface }]}>
                <Txt v="label" style={{ fontSize: 9.5, color: p.kind === 'collab' ? colors.ochreInk : colors.muted }}>{p.kind === 'collab' ? 'Recherche' : 'Texte'}</Txt>
                <Text numberOfLines={4} style={{ fontFamily: fonts.displaySemi, fontSize: 14, lineHeight: 17, color: colors.ink }}>
                  {p.lookingFor ?? p.title ?? p.text}
                </Text>
              </View>
            )}
            {p.kind === 'video' && <Feather name="play" size={14} color={colors.onMedia} style={{ position: 'absolute', top: 8, right: 8 }} />}
            {(p.media?.length ?? 0) > 1 && <Feather name="layers" size={14} color={colors.onMedia} style={{ position: 'absolute', top: 8, right: 8 }} />}
          </Tap>
        );
      })}
    </View>
  );
}

function ProjectCard({ post }: { post: Post }) {
  const { colors } = useTheme();
  const s = useS();
  const collabs = post.collaboratorUsers ?? [];
  return (
    <Tap onPress={() => router.push(`/post/${post.id}`)} scale={0.99} style={s.projectCard}>
      <Image source={post.media?.[0]} style={{ height: 180, backgroundColor: colors.sunken }} contentFit="cover" transition={200} />
      <View style={{ padding: 16, gap: 8 }}>
        <Txt v="label" style={{ color: colors.laterite }}>{categoryById(post.category).label}</Txt>
        <Txt v="h2">{post.title}</Txt>
        <Txt v="small" numberOfLines={2} style={{ color: colors.muted }}>{post.text}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          {collabs.length > 0 ? <AvatarStack users={collabs} size={22} /> : <View />}
          <Txt v="meta">{compact(post.likes)} j’aime · {post.time}</Txt>
        </View>
      </View>
    </Tap>
  );
}

function About({ user }: { user: User }) {
  const { colors } = useTheme();
  const s = useS();
  return (
    <View style={{ padding: space.xl, gap: 28 }}>
      <View>
        <Txt v="label" style={{ marginBottom: 12 }}>Compétences</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {user.skills.map((sk) => (
            <View key={sk} style={s.skill}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13.5, color: colors.ink }}>{sk}</Text>
            </View>
          ))}
        </View>
      </View>

      {user.experiences.length > 0 && (
        <View>
          <Txt v="label" style={{ marginBottom: 12 }}>Expériences</Txt>
          {user.experiences.map((e, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
              <View style={{ alignItems: 'center' }}>
                <View style={[s.dot, i === 0 && { backgroundColor: colors.laterite, borderColor: colors.laterite }]} />
                {i < user.experiences.length - 1 && <View style={s.line} />}
              </View>
              <View style={{ flex: 1, paddingBottom: 18 }}>
                <Txt v="h3">{e.role}</Txt>
                <Txt v="small">{e.org}{e.place ? ` · ${e.place}` : ''}</Txt>
                <Txt v="meta" style={{ marginTop: 2 }}>{e.period}</Txt>
              </View>
            </View>
          ))}
        </View>
      )}

      {user.education.length > 0 && (
        <View>
          <Txt v="label" style={{ marginBottom: 12 }}>Formation</Txt>
          {user.education.map((e, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <View style={s.eduIcon}>
                <Feather name="book" size={18} color={colors.river} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt v="h3">{e.degree}</Txt>
                <Txt v="small">{e.school}</Txt>
                <Txt v="meta">{e.period}</Txt>
              </View>
            </View>
          ))}
        </View>
      )}

      {user.links.length > 0 && (
        <View>
          <Txt v="label" style={{ marginBottom: 12 }}>Liens</Txt>
          {user.links.map((l) => (
            <View key={l.url} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Feather name="external-link" size={15} color={colors.river} />
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14.5, color: colors.river }}>{l.label}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const useS = makeStyles((colors) => ({
  coverBar: { position: 'absolute', left: space.md, right: space.md, flexDirection: 'row', justifyContent: 'space-between' },
  openBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.forestSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, marginBottom: 6 },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: 18, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  statSep: { width: 1, height: 30, backgroundColor: colors.line, marginRight: 16 },
  completion: { marginTop: 18, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, gap: 10 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.sunken, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.laterite, borderRadius: 3 },
  todo: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.lateriteSoft },
  projectCard: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  skill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.lineStrong, backgroundColor: colors.paper, marginTop: 4 },
  line: { flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 2 },
  eduIcon: { width: 42, height: 42, borderRadius: 10, backgroundColor: colors.riverSoft, alignItems: 'center', justifyContent: 'center' },
}));
