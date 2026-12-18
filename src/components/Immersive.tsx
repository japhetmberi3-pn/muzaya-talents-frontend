import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ListViewToken,
} from 'react-native';
import { chatApi, errorMessage, postsApi } from '@/api';
import { useCategories } from '@/api/hooks';
import { categoryById } from '@/data/categories';
import type { Post } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, radius, useTheme } from '@/theme';
import { Avatar, compact, Tap, Verified } from './ui';

/**
 * Fil plein écran façon TikTok / Reels : une publication par écran, on glisse vers le haut.
 * Sert pour « Pour toi », « Abonnements » et le flux vidéo.
 */
export function ImmersiveFeed({
  posts,
  height,
  bottomSpace,
  paused,
  loading,
  empty,
  onEndReached,
  footerLoading,
}: {
  posts: Post[];
  /** Hauteur d'un écran de publication (zone visible). */
  height: number;
  /** Espace à garder libre en bas (barre d'onglets ou zone sûre). */
  bottomSpace: number;
  /** Écran masqué : on coupe les vidéos. */
  paused?: boolean;
  loading?: boolean;
  empty?: React.ReactNode;
  onEndReached?: () => void;
  footerLoading?: boolean;
}) {
  const { settings } = useApp();
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(settings.dataSaver);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    if (viewableItems[0]?.index != null) setActive(viewableItems[0].index);
  }).current;

  if (!height) return null;

  return (
    <FlatList
      data={posts}
      keyExtractor={(p) => p.id}
      pagingEnabled
      snapToInterval={height}
      decelerationRate="fast"
      showsVerticalScrollIndicator={false}
      getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
      onViewableItemsChanged={onViewable}
      viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
      windowSize={3}
      initialNumToRender={2}
      maxToRenderPerBatch={2}
      onEndReached={onEndReached}
      onEndReachedThreshold={1.5}
      style={{ backgroundColor: '#000' }}
      ListEmptyComponent={
        <View style={{ height, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
          {loading ? <ActivityIndicator color="#fff" /> : empty}
        </View>
      }
      ListFooterComponent={footerLoading ? <ActivityIndicator style={{ margin: 16 }} color="#fff" /> : undefined}
      renderItem={({ item, index }) => (
        <ImmersiveItem
          post={item}
          height={height}
          bottomSpace={bottomSpace}
          active={!paused && index === active}
          autoplay={settings.autoplay}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
        />
      )}
    />
  );
}

function ImmersiveItem({
  post,
  height,
  bottomSpace,
  active,
  autoplay,
  muted,
  onToggleMute,
}: {
  post: Post;
  height: number;
  bottomSpace: number;
  active: boolean;
  autoplay: boolean;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const { colors } = useTheme();
  const { likeState, toggleLike, isSaved, toggleSave, isFollowing, toggleFollow, meId } = useApp();
  const categories = useCategories();
  const author = post.author!;
  const cat = categoryById(post.category, categories);
  const { liked, likes } = likeState(post);
  const isVideo = post.kind === 'video';
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const heart = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);
  const viewed = useRef(false);

  useEffect(() => {
    setPlaying(isVideo && active && autoplay);
  }, [active, autoplay, isVideo]);

  useEffect(() => {
    if (isVideo && playing && !viewed.current) {
      viewed.current = true;
      postsApi.view(post.id).catch(() => undefined);
    }
  }, [isVideo, playing, post.id]);

  // Toucher : lecture / pause (vidéo). Double toucher : j'aime.
  const onTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      if (!liked) toggleLike(post);
      heart.setValue(0);
      Animated.sequence([
        Animated.spring(heart, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 12 }),
        Animated.timing(heart, { toValue: 0, duration: 260, delay: 300, useNativeDriver: true }),
      ]).start();
    } else if (isVideo) {
      setTimeout(() => {
        if (Date.now() - lastTap.current >= 280) setPlaying((p) => !p);
      }, 290);
    }
    lastTap.current = now;
  };

  const contact = async () => {
    try {
      const context = post.kind === 'project' && post.title ? `Projet · ${post.title.slice(0, 120)}` : undefined;
      const conv = await chatApi.open(author.id, undefined, context);
      router.push(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Conversation impossible', errorMessage(e));
    }
  };

  const share = async () => {
    const r = await Share.share({ message: `${post.title ?? post.text.slice(0, 80)} — sur Muzaya Talents (@${author.username})` });
    if (r.action === Share.sharedAction) postsApi.share(post.id).catch(() => undefined);
  };

  const mine = author.id === meId;
  const kindLabel = { project: 'Projet', article: 'Article', collab: 'Collaboration', video: null, images: null }[post.kind];

  return (
    <View style={{ height, backgroundColor: '#000', overflow: 'hidden' }}>
      {/* Fond : média ou carte typographique */}
      <Pressable onPress={onTap} style={StyleSheet.absoluteFill}>
        {post.kind === 'article' || post.kind === 'collab' ? (
          <TextBackground post={post} />
        ) : post.kind === 'video' ? (
          <>
            <Image source={post.media?.[0]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            {post.videoUrl ? <Player uri={post.videoUrl} playing={playing} muted={muted} /> : null}
          </>
        ) : (
          <Gallery media={post.media ?? []} height={height} onTap={onTap} />
        )}
        <LinearGradient colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']} style={[s.fade, { top: 0, height: 150 }]} pointerEvents="none" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.82)']} style={[s.fade, { bottom: 0, height: 340 }]} pointerEvents="none" />
      </Pressable>

      {isVideo && !playing && (
        <View style={s.center} pointerEvents="none">
          <View style={s.playBig}>
            <Feather name="play" size={30} color="#fff" style={{ marginLeft: 4 }} />
          </View>
          {!autoplay && active && <Text style={s.hint}>Touche pour lancer la vidéo</Text>}
        </View>
      )}

      <Animated.View pointerEvents="none" style={[s.center, { opacity: heart, transform: [{ scale: heart.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
        <MaterialCommunityIcons name="heart" size={110} color={colors.ochre} />
      </Animated.View>

      {/* Colonne d'actions */}
      <View style={[s.rail, { bottom: bottomSpace + 96 }]}>
        <View style={{ alignItems: 'center', marginBottom: 6 }}>
          <View style={{ borderWidth: 2, borderColor: '#fff', borderRadius: 30 }}>
            <Avatar user={author} size={46} onPress={() => router.push(`/profile/${author.username}`)} />
          </View>
          {!mine && !isFollowing(author) && (
            <Tap onPress={() => toggleFollow(author)} style={[s.followPlus, { backgroundColor: colors.ochre }]} scale={0.85}>
              <Feather name="plus" size={13} color="#14231E" />
            </Tap>
          )}
        </View>
        <RailBtn icon={liked ? 'heart' : 'heart-outline'} color={liked ? colors.ochre : '#fff'} label={compact(likes)} onPress={() => toggleLike(post)} />
        <RailBtn icon="comment-outline" label={compact(post.comments)} onPress={() => router.push(`/post/${post.id}`)} />
        {!mine && <RailBtn icon="send-outline" label="Contacter" onPress={contact} />}
        <RailBtn icon={isSaved(post) ? 'bookmark' : 'bookmark-outline'} label="Enreg." onPress={() => toggleSave(post)} />
        <RailBtn icon="share-outline" label={compact(post.shares)} onPress={share} />
        {isVideo && <RailBtn icon={muted ? 'volume-off' : 'volume-high'} label={muted ? 'Son coupé' : 'Son'} onPress={onToggleMute} />}
      </View>

      {/* Infos */}
      <View style={[s.info, { bottom: bottomSpace + 18 }]}>
        {kindLabel && (
          <View style={s.kicker}>
            <Text style={s.kickerText}>
              {kindLabel}
              {cat.label ? ` · ${cat.label}` : ''}
            </Text>
          </View>
        )}
        <Tap onPress={() => router.push(`/profile/${author.username}`)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={s.author}>{author.name}</Text>
          {author.verified && <Verified size={14} />}
        </Tap>
        {!!author.headline && <Text style={s.headline} numberOfLines={1}>{author.headline}</Text>}
        {post.kind === 'project' && !!post.title && <Text style={s.title}>{post.title}</Text>}
        {(post.kind === 'images' || post.kind === 'video' || post.kind === 'project') && !!post.text && (
          <Pressable onPress={() => setExpanded(!expanded)}>
            <Text style={s.caption} numberOfLines={expanded ? undefined : 2}>
              {post.text}
              {post.hashtags.length ? <Text style={{ fontFamily: fonts.bodyBold }}>{'  '}{post.hashtags.map((h) => `#${h}`).join(' ')}</Text> : null}
            </Text>
          </Pressable>
        )}
        {post.kind === 'project' && (
          <Tap onPress={() => router.push(`/post/${post.id}`)} style={s.cta}>
            <Text style={s.ctaText}>Voir le projet</Text>
            <Feather name="arrow-right" size={14} color="#fff" />
          </Tap>
        )}
        {isVideo && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <Feather name="eye" size={13} color="rgba(255,255,255,0.75)" />
            <Text style={s.meta}>{compact(post.views ?? 0)} vues · {post.time}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** Photos d'une publication : on glisse à l'horizontale, points en bas. */
function Gallery({ media, height, onTap }: { media: string[]; height: number; onTap: () => void }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  if (media.length <= 1) return <Image source={media[0]} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />;
  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={StyleSheet.absoluteFill}
      >
        {media.map((m) => (
          <Pressable key={m} onPress={onTap}>
            <Image source={m} style={{ width, height }} contentFit="cover" transition={200} />
          </Pressable>
        ))}
      </ScrollView>
      <View style={s.dots} pointerEvents="none">
        {media.map((m, i) => (
          <View key={m} style={[s.dot, i === index && s.dotOn]} />
        ))}
      </View>
    </>
  );
}

/** Article ou demande de collaboration : grande carte typographique plein écran. */
function TextBackground({ post }: { post: Post }) {
  const { colors } = useTheme();
  const collab = post.kind === 'collab';
  return (
    <LinearGradient
      colors={collab ? ['#3A2A07', '#14231E'] : ['#17453B', '#0B1512']}
      style={[StyleSheet.absoluteFill, { justifyContent: 'center', paddingHorizontal: 28, paddingRight: 86 }]}
    >
      {post.media?.[0] && !collab && (
        <Image source={post.media[0]} style={[StyleSheet.absoluteFill, { opacity: 0.25 }]} contentFit="cover" />
      )}
      <Text style={[s.bigLabel, { color: colors.ochre }]}>{collab ? 'Recherche' : 'Article'}</Text>
      <Text style={s.bigTitle}>{collab ? post.lookingFor : post.title}</Text>
      <Text style={s.bigText} numberOfLines={6}>
        {post.text}
      </Text>
      {collab && !!post.location && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
          <Feather name="map-pin" size={14} color="rgba(255,255,255,0.8)" />
          <Text style={s.meta}>{post.location}</Text>
        </View>
      )}
      <Tap
        onPress={() => (collab ? router.push(`/post/${post.id}`) : router.push(`/article/${post.id}`))}
        style={[s.cta, { marginTop: 22, backgroundColor: colors.ochre, borderColor: colors.ochre }]}
      >
        <Text style={[s.ctaText, { color: '#14231E' }]}>{collab ? 'Voir et proposer mon profil' : 'Lire l’article'}</Text>
        <Feather name="arrow-right" size={14} color="#14231E" />
      </Tap>
    </LinearGradient>
  );
}

/** Lecture réelle quand la publication a un fichier vidéo (sinon : affiche seule). */
function Player({ uri, playing, muted }: { uri: string; playing: boolean; muted: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
  });
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  useEffect(() => {
    if (playing) player.play();
    else player.pause();
  }, [player, playing]);
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

function RailBtn({ icon, label, onPress, color = '#fff' }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; onPress?: () => void; color?: string }) {
  return (
    <Tap onPress={onPress} style={{ alignItems: 'center', gap: 3 }} scale={0.88}>
      <MaterialCommunityIcons name={icon} size={30} color={color} style={s.shadow} />
      <Text style={[s.railLabel, s.shadow]}>{label}</Text>
    </Tap>
  );
}

const s = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0 },
  center: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', gap: 14 },
  playBig: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(0,0,0,0.42)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center' },
  hint: { color: 'rgba(255,255,255,0.85)', fontFamily: fonts.bodySemi, fontSize: 12.5, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  rail: { position: 'absolute', right: 10, alignItems: 'center', gap: 16 },
  followPlus: { position: 'absolute', bottom: -9, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  railLabel: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 11.5 },
  shadow: { textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  info: { position: 'absolute', left: 16, right: 84 },
  kicker: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.sm, marginBottom: 8 },
  kickerText: { color: '#fff', fontFamily: fonts.bodyHeavy, fontSize: 10.5, letterSpacing: 1, textTransform: 'uppercase' },
  author: { color: '#fff', fontFamily: fonts.bodyHeavy, fontSize: 16 },
  headline: { color: 'rgba(255,255,255,0.75)', fontFamily: fonts.body, fontSize: 12.5, marginTop: 1 },
  title: { color: '#fff', fontFamily: fonts.display, fontSize: 22, lineHeight: 26, marginTop: 10 },
  caption: { color: '#fff', fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, marginTop: 8 },
  meta: { color: 'rgba(255,255,255,0.8)', fontFamily: fonts.bodySemi, fontSize: 12.5 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 14, height: 36, borderRadius: radius.pill, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  ctaText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 13.5 },
  dots: { position: 'absolute', top: 64, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' },
  dotOn: { backgroundColor: '#fff', width: 16 },
  bigLabel: { fontFamily: fonts.bodyHeavy, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 10 },
  bigTitle: { color: '#fff', fontFamily: fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.6 },
  bigText: { color: 'rgba(255,255,255,0.85)', fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: 14 },
});

