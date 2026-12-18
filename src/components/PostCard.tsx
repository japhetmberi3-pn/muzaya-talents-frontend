import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Alert, Animated, Share, StyleSheet, Text, View } from 'react-native';
import { chatApi, errorMessage, postsApi } from '@/api';
import { useCategories } from '@/api/hooks';
import { categoryById } from '@/data/categories';
import type { Post } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';
import { Avatar, AvatarStack, Button, compact, NameLine, Tap, Txt } from './ui';

const kindLabel: Record<Post['kind'], string | null> = {
  video: null,
  images: null,
  article: 'Article',
  project: 'Projet',
  collab: 'Collaboration',
};

export function PostCard({ post, detailed }: { post: Post; detailed?: boolean }) {
  const { colors } = useTheme();
  const s = useS();
  const author = post.author!;
  const cat = categoryById(post.category, useCategories());
  const openPost = () => {
    if (post.kind === 'article') router.push(`/article/${post.id}`);
    else if (post.kind === 'video') router.push({ pathname: '/reels', params: { start: post.id } });
    else if (!detailed) router.push(`/post/${post.id}`);
  };
  const openAuthor = () => router.push(`/profile/${author.username}`);

  return (
    <View style={s.card}>
      {/* Auteur */}
      <View style={s.head}>
        <Avatar user={author} size={42} onPress={openAuthor} />
        <Tap onPress={openAuthor} scale={1} style={{ flex: 1, gap: 1 }}>
          <NameLine user={author} />
          <Txt v="meta" numberOfLines={1}>
            {author.headline ? `${author.headline.split('·')[0].trim()} · ` : ''}{post.time}
          </Txt>
        </Tap>
        <Feather name="more-horizontal" size={20} color={colors.muted} />
      </View>

      {kindLabel[post.kind] && (
        <View style={s.kickerRow}>
          <View style={[s.kickerDot, { backgroundColor: post.kind === 'collab' ? colors.ochre : colors[cat.tint] }]} />
          <Txt v="label" style={{ color: colors.inkSoft }}>
            {kindLabel[post.kind]}{cat.label ? ` · ${cat.label}` : ''}
          </Txt>
        </View>
      )}

      {post.kind === 'article' && <ArticleBody post={post} onPress={openPost} />}
      {post.kind === 'collab' && <CollabBody post={post} />}
      {post.kind === 'project' && <ProjectBody post={post} onPress={openPost} detailed={detailed} />}
      {(post.kind === 'images' || post.kind === 'video') && (
        <>
          <Tap onPress={openPost} scale={1}>
            <Txt v="body" style={s.text} numberOfLines={detailed ? undefined : 4}>
              {post.text}
            </Txt>
          </Tap>
          {post.kind === 'images' ? <ImageGrid media={post.media ?? []} onPress={openPost} /> : <VideoPoster post={post} onPress={openPost} />}
        </>
      )}

      {post.hashtags.length > 0 && post.kind !== 'collab' && (
        <Text style={s.tags}>
          {post.hashtags.map((h) => `#${h}`).join('  ')}
        </Text>
      )}

      <Actions post={post} onComment={() => router.push(`/post/${post.id}`)} />
    </View>
  );
}

/* ───────── Images ───────── */

function ImageGrid({ media, onPress }: { media: string[]; onPress: () => void }) {
  const { colors } = useTheme();
  const s = useS();
  if (media.length === 0) return null;
  if (media.length === 1)
    return (
      <Tap onPress={onPress} scale={0.99}>
        <Image source={media[0]} style={[s.media, { aspectRatio: 4 / 5 }]} contentFit="cover" transition={250} />
      </Tap>
    );
  const [a, b, c] = media;
  const extra = media.length - 3;
  return (
    <Tap onPress={onPress} scale={0.99} style={[s.media, { aspectRatio: 1.15, flexDirection: 'row', gap: 3, overflow: 'hidden' }]}>
      <Image source={a} style={{ flex: 1.35 }} contentFit="cover" transition={250} />
      <View style={{ flex: 1, gap: 3 }}>
        <Image source={b} style={{ flex: 1 }} contentFit="cover" transition={250} />
        {c && (
          <View style={{ flex: 1 }}>
            <Image source={c} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
            {extra > 0 && (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(26,23,18,0.55)', alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: colors.onMedia, fontFamily: fonts.display, fontSize: 26 }}>+{extra}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    </Tap>
  );
}

/* ───────── Vidéo ───────── */

function VideoPoster({ post, onPress }: { post: Post; onPress: () => void }) {
  const { colors } = useTheme();
  const s = useS();
  return (
    <Tap onPress={onPress} scale={0.99} style={[s.media, { aspectRatio: 4 / 5, overflow: 'hidden' }]}>
      <Image source={post.media?.[0]} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      <View style={s.playWrap}>
        <View style={s.play}>
          <Feather name="play" size={24} color={'#1A1712'} style={{ marginLeft: 3 }} />
        </View>
      </View>
      <View style={s.videoMeta}>
        <View style={s.pill}>
          <Feather name="eye" size={12} color={colors.onMedia} />
          <Text style={s.pillText}>{compact(post.views ?? 0)}</Text>
        </View>
        <View style={s.pill}>
          <Text style={s.pillText}>{post.duration}</Text>
        </View>
      </View>
    </Tap>
  );
}

/* ───────── Article ───────── */

function ArticleBody({ post, onPress }: { post: Post; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Tap onPress={onPress} scale={0.99} style={{ paddingHorizontal: space.xl }}>
      <Txt v="h1" style={{ fontSize: 24, lineHeight: 29, marginBottom: 8 }}>
        {post.title}
      </Txt>
      <Txt v="body" numberOfLines={3} style={{ color: colors.muted }}>
        {post.text}
      </Txt>
      {post.media?.[0] && <Image source={post.media[0]} style={{ marginTop: 14, height: 170, borderRadius: radius.md }} contentFit="cover" transition={250} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
        <Feather name="clock" size={13} color={colors.muted} />
        <Txt v="meta">Lecture {post.readTime}</Txt>
        <Text style={{ marginLeft: 'auto', fontFamily: fonts.bodyBold, color: colors.laterite, fontSize: 13.5 }}>Lire l’article →</Text>
      </View>
    </Tap>
  );
}

/* ───────── Projet ───────── */

function ProjectBody({ post, onPress, detailed }: { post: Post; onPress: () => void; detailed?: boolean }) {
  const { colors } = useTheme();
  const s = useS();
  const collabs = post.collaboratorUsers ?? [];
  return (
    <View>
      <Tap onPress={onPress} scale={1} style={{ paddingHorizontal: space.xl }}>
        <Txt v="h2" style={{ marginBottom: 6 }}>
          {post.title}
        </Txt>
        <Txt v="body" numberOfLines={detailed ? undefined : 3}>
          {post.text}
        </Txt>
      </Tap>
      <ImageGrid media={post.media ?? []} onPress={onPress} />
      <View style={{ paddingHorizontal: space.xl, marginTop: 12, gap: 12 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {post.skills?.map((sk) => (
            <View key={sk} style={s.skill}>
              <Text style={s.skillText}>{sk}</Text>
            </View>
          ))}
        </View>
        {collabs.length > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <AvatarStack users={collabs} size={24} />
            <Txt v="meta">
              Avec <Text style={{ fontFamily: fonts.bodyBold, color: colors.inkSoft }}>{collabs.map((c) => c.name.split(' ')[0]).join(', ')}</Text>
            </Txt>
          </View>
        )}
        {!post.isMine && post.author && <ContactArtist post={post} />}
      </View>
    </View>
  );
}

/** Contacter l'auteur d'un projet : la conversation s'ouvre avec le projet en contexte. */
function ContactArtist({ post }: { post: Post }) {
  const [busy, setBusy] = useState(false);
  const contact = async () => {
    setBusy(true);
    try {
      const conv = await chatApi.open(post.author!.id, undefined, `Projet · ${(post.title ?? '').slice(0, 120)}`);
      router.push(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Conversation impossible', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button
      label={busy ? 'Ouverture…' : `Contacter ${post.author!.name.split(' ')[0]}`}
      kind="outline"
      size="sm"
      icon="send"
      onPress={contact}
      disabled={busy}
      style={{ alignSelf: 'flex-start' }}
    />
  );
}

/* ───────── Collaboration ───────── */

function CollabBody({ post }: { post: Post }) {
  const { colors } = useTheme();
  const s = useS();
  return (
    <View style={s.collab}>
      <Txt v="label" style={{ color: colors.ochreInk }}>Recherche</Txt>
      <Txt v="h2" style={{ marginTop: 4 }}>{post.lookingFor}</Txt>
      <Txt v="body" style={{ marginTop: 8 }}>{post.text}</Txt>
      <View style={{ gap: 6, marginTop: 14 }}>
        {!!post.location && <Meta icon="map-pin" text={post.location} />}
        {!!post.deadline && <Meta icon="calendar" text={post.deadline} />}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        {post.isMine ? (
          <Button label="Voir les réponses" kind="ink" size="sm" icon="message-square" onPress={() => router.push('/(tabs)/messages')} />
        ) : (
          <ProposeButton post={post} />
        )}
        <Button label="Détails" kind="outline" size="sm" onPress={() => router.push(`/post/${post.id}`)} />
      </View>
    </View>
  );
}

/** « Proposer mon profil » : ouvre une conversation avec l'auteur de la demande. */
function ProposeButton({ post }: { post: Post }) {
  const [sending, setSending] = useState(false);
  const propose = async () => {
    setSending(true);
    try {
      const conv = await postsApi.propose(post.id);
      router.push(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Proposition non envoyée', errorMessage(e));
    } finally {
      setSending(false);
    }
  };
  return <Button label={sending ? 'Envoi…' : 'Proposer mon profil'} kind="ink" size="sm" icon="send" onPress={propose} disabled={sending} />;
}

const Meta = ({ icon, text }: { icon: keyof typeof Feather.glyphMap; text: string }) => {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Feather name={icon} size={14} color={colors.inkSoft} />
      <Txt v="small">{text}</Txt>
    </View>
  );
};

/* ───────── Barre d'actions ───────── */

export function Actions({ post, onComment }: { post: Post; onComment?: () => void }) {
  const { colors } = useTheme();
  const s = useS();
  const { likeState, toggleLike, isSaved: savedFor, toggleSave } = useApp();
  const { liked: isLiked, likes } = likeState(post);
  const isSaved = savedFor(post);
  const pop = useRef(new Animated.Value(1)).current;

  const like = () => {
    toggleLike(post);
    pop.setValue(0.7);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 14 }).start();
  };

  return (
    <View style={s.actions}>
      <Tap onPress={like} scale={1} style={s.action} hitSlop={6}>
        <Animated.View style={{ transform: [{ scale: pop }] }}>
          <MaterialCommunityIcons name={isLiked ? 'heart' : 'heart-outline'} size={23} color={isLiked ? colors.ochre : colors.inkSoft} />
        </Animated.View>
        <Text style={[s.count, isLiked && { color: colors.ochreInk }]}>{compact(likes)}</Text>
      </Tap>
      <Tap onPress={onComment} style={s.action} hitSlop={6}>
        <Feather name="message-circle" size={21} color={colors.inkSoft} />
        <Text style={s.count}>{compact(post.comments)}</Text>
      </Tap>
      <Tap
        onPress={async () => {
          const r = await Share.share({ message: `${post.title ?? post.text.slice(0, 80)} — sur Muzaya Talents (@${post.author?.username ?? ''})` });
          if (r.action === Share.sharedAction) postsApi.share(post.id).catch(() => undefined);
        }}
        style={s.action}
        hitSlop={6}
      >
        <Feather name="repeat" size={20} color={colors.inkSoft} />
        <Text style={s.count}>{compact(post.shares)}</Text>
      </Tap>
      <View style={{ flex: 1 }} />
      <Tap onPress={() => toggleSave(post)} hitSlop={8}>
        <MaterialCommunityIcons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={23} color={isSaved ? colors.ink : colors.inkSoft} />
      </Tap>
    </View>
  );
}

const useS = makeStyles((colors) => ({
  card: { backgroundColor: colors.surface, paddingTop: space.lg, paddingBottom: 6, borderBottomWidth: 1, borderColor: colors.line },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.xl, marginBottom: 12 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.xl, marginBottom: 10 },
  kickerDot: { width: 8, height: 8, borderRadius: 2 },
  text: { paddingHorizontal: space.xl, color: colors.ink },
  media: { marginTop: 12, marginHorizontal: space.md, borderRadius: radius.lg, backgroundColor: colors.sunken },
  tags: { paddingHorizontal: space.xl, marginTop: 12, fontFamily: fonts.bodySemi, fontSize: 13.5, color: colors.river },
  playWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  play: { width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(251,248,242,0.92)', alignItems: 'center', justifyContent: 'center' },
  videoMeta: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', justifyContent: 'space-between' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(26,23,18,0.7)', paddingHorizontal: 10, height: 26, borderRadius: 13 },
  pillText: { color: colors.onMedia, fontFamily: fonts.bodyBold, fontSize: 12 },
  skill: { borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 6, paddingHorizontal: 9, paddingVertical: 4 },
  skillText: { fontFamily: fonts.bodySemi, fontSize: 12.5, color: colors.inkSoft },
  collab: {
    marginHorizontal: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.ochreSoft,
    borderLeftWidth: 4,
    borderLeftColor: colors.ochre,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 22, paddingHorizontal: space.xl, paddingVertical: 14 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { fontFamily: fonts.bodySemi, fontSize: 13.5, color: colors.inkSoft },
}));
