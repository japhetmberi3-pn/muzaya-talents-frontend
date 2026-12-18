import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TalentCard } from '@/components/TalentCard';
import { Avatar, Chip, compact, NameLine, SectionHead, Tap, Txt } from '@/components/ui';
import { discoverApi, feedApi, usersApi, type SearchAll } from '@/api';
import { useCategories } from '@/api/hooks';
import { categoryById } from '@/data/categories';
import type { CategoryId, Post, UserSummary } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

const FILTERS = ['Tout', 'Artistes', 'Structures', 'Projets', 'Publications', 'Articles'] as const;
type Filter = (typeof FILTERS)[number];
const CITIES = ['Toutes villes', 'Brazzaville', 'Pointe-Noire', 'Dolisie', 'Oyo'];

/** Valeur retardée : la recherche part quand on arrête de taper (économie de données). */
function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const EMPTY: SearchAll = { talents: [], companies: [], projects: [], posts: [], articles: [], collabs: [], hashtags: [], skills: [] };

export default function Discover() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const s = useS();
  const categories = useCategories();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('Tout');
  const [city, setCity] = useState(CITIES[0]);
  const [domain, setDomain] = useState<CategoryId | null>(null);
  const searching = q.trim().length > 0 || domain !== null;
  const term = useDebounced(q.trim());

  const search = useQuery({
    queryKey: ['search', term, domain, city],
    queryFn: () => discoverApi.searchAll({ q: term, category: domain, city: city === CITIES[0] ? null : city }),
    enabled: searching,
    placeholderData: (prev) => prev,
  });
  const found = search.data ?? EMPTY;
  const results = {
    talents: found.talents,
    companies: found.companies,
    posts: [...found.posts, ...found.collabs],
    projects: found.projects,
    articles: found.articles,
  };
  const tags = useQuery({ queryKey: ['hashtags', 'trending'], queryFn: discoverApi.trendingTags, staleTime: 5 * 60_000 });
  const talents = useQuery({ queryKey: ['suggestions', 'discover'], queryFn: () => usersApi.suggestions(12), staleTime: 5 * 60_000 });
  const trending = useQuery({ queryKey: ['feed', 'trending'], queryFn: () => feedApi.trending(12), staleTime: 5 * 60_000 });
  const projects = (trending.data ?? []).filter((p) => p.kind === 'project' || p.kind === 'article').slice(0, 5);

  const show = (f: Filter) => filter === 'Tout' || filter === f;
  const total = Object.values(results).reduce((n, l) => n + l.length, 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: space.xl, paddingBottom: 12 }}>
        {!searching && <Txt v="display" style={{ marginBottom: 14 }}>Découvrir</Txt>}
        <View style={s.search}>
          <Feather name="search" size={18} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Talents, compétences, #hashtags…"
            placeholderTextColor={colors.faint}
            style={s.searchInput}
            returnKeyType="search"
          />
          {searching && (
            <Tap
              onPress={() => {
                setQ('');
                setDomain(null);
              }}
              hitSlop={10}
            >
              <Feather name="x-circle" size={18} color={colors.muted} />
            </Tap>
          )}
        </View>
      </View>

      {searching ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl, paddingBottom: 10 }} style={{ flexGrow: 0 }}>
            {FILTERS.map((f) => (
              <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl, paddingBottom: 12 }} style={{ flexGrow: 0 }}>
            {CITIES.map((c) => (
              <Chip key={c} label={c} icon={c === CITIES[0] ? 'map-pin' : undefined} active={city === c} tone="accent" onPress={() => setCity(c)} />
            ))}
          </ScrollView>
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <Txt v="meta" style={{ paddingHorizontal: space.xl, marginBottom: 8 }}>
              {total} résultat{total > 1 ? 's' : ''}
              {domain ? ` · ${categoryById(domain, categories).label}` : ''}
            </Txt>
            {show('Artistes') && results.talents.length > 0 && <ResultGroup title="Artistes" users={results.talents} />}
            {show('Structures') && results.companies.length > 0 && <ResultGroup title="Structures" users={results.companies} />}
            {show('Projets') && results.projects.length > 0 && <PostGroup title="Projets" posts={results.projects} />}
            {show('Publications') && results.posts.length > 0 && <PostGroup title="Publications" posts={results.posts} />}
            {show('Articles') && results.articles.length > 0 && <PostGroup title="Articles" posts={results.articles} />}
            {search.isFetching && total === 0 && <ActivityIndicator style={{ margin: 30 }} color={colors.laterite} />}
            {!search.isFetching && total === 0 && (
              <View style={{ alignItems: 'center', padding: 40, gap: 8 }}>
                <Feather name="search" size={28} color={colors.faint} />
                <Txt v="h3">Aucun résultat</Txt>
                <Txt v="small" style={{ color: colors.muted, textAlign: 'center' }}>Essaie un autre mot-clé ou élargis la ville.</Txt>
              </View>
            )}
          </ScrollView>
        </>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          {/* Domaines */}
          <View style={s.grid}>
            {categories.map((c, i) => {
              const rest = (categories.length - 2) % 3;
              const big = i < 2 || (rest > 0 && i >= categories.length - rest);
              return (
              <Tap
                key={c.id}
                onPress={() => setDomain(c.id)}
                style={[s.cat, { backgroundColor: colors[c.soft], width: big ? '48.6%' : '31.6%', minHeight: big ? 104 : 92 }]}
              >
                <Feather name={c.icon as keyof typeof Feather.glyphMap} size={big ? 22 : 18} color={colors[c.tint]} />
                <View>
                  <Text style={[s.catLabel, !big && { fontSize: 13 }]} numberOfLines={1}>
                    {big ? c.label : c.short}
                  </Text>
                  <Text style={s.catCount}>{c.talents > 0 ? `${compact(c.talents)} talent${c.talents > 1 ? 's' : ''}` : ' '}</Text>
                </View>
              </Tap>
              );
            })}
          </View>

          {/* Tendances */}
          <SectionHead title="Tendances au Congo" style={{ marginTop: 28 }} />
          <View style={{ paddingHorizontal: space.xl }}>
            {(tags.data?.data ?? []).map((t, i) => (
              <Tap key={t.tag} onPress={() => setQ(`#${t.tag}`)} style={s.trend} scale={0.99}>
                <Text style={s.trendRank}>{String(i + 1).padStart(2, '0')}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.trendTag}>#{t.tag}</Text>
                  <Txt v="meta">{t.posts.toLocaleString('fr-FR')} publication{t.posts > 1 ? 's' : ''}</Txt>
                </View>
                <Feather name="arrow-up-right" size={18} color={colors.faint} />
              </Tap>
            ))}
          </View>

          {/* Talents montants */}
          <SectionHead title="Artistes à découvrir" style={{ marginTop: 28 }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: space.xl }}>
            {talents.isLoading && <ActivityIndicator color={colors.laterite} />}
            {(talents.data ?? []).map((u) => (
              <TalentCard key={u.id} user={u} />
            ))}
          </ScrollView>

          {/* Réalisations remarquées */}
          <SectionHead title="Projets remarqués" style={{ marginTop: 28 }} />
          <View style={{ paddingHorizontal: space.xl, gap: 14 }}>
            {trending.isLoading && <ActivityIndicator color={colors.laterite} />}
            {projects.map((p) => (
              <ProjectRow key={p.id} post={p} />
            ))}
          </View>

        </ScrollView>
      )}
    </View>
  );
}

function ResultGroup({ title, users: list }: { title: string; users: UserSummary[] }) {
  const { isFollowing, toggleFollow } = useApp();
  const { colors } = useTheme();
  const s = useS();
  return (
    <View style={{ marginBottom: 18 }}>
      <Txt v="label" style={{ paddingHorizontal: space.xl, marginBottom: 6 }}>{title}</Txt>
      {list.map((u) => {
        const on = isFollowing(u);
        return (
          <Tap key={u.id} onPress={() => router.push(`/profile/${u.username}`)} style={s.userRow} scale={0.99}>
            <Avatar user={u} size={46} />
            <View style={{ flex: 1 }}>
              <NameLine user={u} />
              <Txt v="meta" numberOfLines={1}>{u.headline}</Txt>
              <Txt v="meta" style={{ color: colors.faint }}>
                {u.city}{u.followers !== undefined ? ` · ${compact(u.followers)} abonné${u.followers > 1 ? 's' : ''}` : ''}
              </Txt>
            </View>
            <Tap
              onPress={() => toggleFollow(u)}
              style={[s.smallBtn, on ? { backgroundColor: 'transparent', borderColor: colors.lineStrong } : null]}
            >
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: on ? colors.inkSoft : colors.paper }}>{on ? 'Suivi' : 'Suivre'}</Text>
            </Tap>
          </Tap>
        );
      })}
    </View>
  );
}

function PostGroup({ title, posts }: { title: string; posts: Post[] }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Txt v="label" style={{ paddingHorizontal: space.xl, marginBottom: 10 }}>{title}</Txt>
      <View style={{ paddingHorizontal: space.xl, gap: 12 }}>
        {posts.map((p) => (
          <ProjectRow key={p.id} post={p} />
        ))}
      </View>
    </View>
  );
}

function ProjectRow({ post }: { post: Post }) {
  const { colors } = useTheme();
  const s = useS();
  const a = post.author;
  const open = () =>
    post.kind === 'article'
      ? router.push(`/article/${post.id}`)
      : post.kind === 'video'
        ? router.push({ pathname: '/reels', params: { start: post.id } })
        : router.push(`/post/${post.id}`);
  return (
    <Tap onPress={open} style={s.projectRow} scale={0.99}>
      {post.media?.[0] ? (
        <Image source={post.media[0]} style={s.projectImg} contentFit="cover" transition={200} />
      ) : (
        <View style={[s.projectImg, { backgroundColor: colors.ochreSoft, alignItems: 'center', justifyContent: 'center' }]}>
          <Feather name="users" size={22} color={colors.ochre} />
        </View>
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <Txt v="label" style={{ fontSize: 10 }}>{categoryById(post.category).label}</Txt>
        <Text numberOfLines={2} style={{ fontFamily: fonts.bodyBold, fontSize: 14.5, lineHeight: 19, color: colors.ink }}>
          {post.title ?? post.lookingFor ?? post.text}
        </Text>
        <Txt v="meta" numberOfLines={1}>
          {a?.name} · {compact(post.likes)} j’aime
        </Txt>
      </View>
    </Tap>
  );
}

const useS = makeStyles((colors) => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  searchInput: { flex: 1, height: '100%', fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: space.xl, paddingTop: 4 },
  cat: { borderRadius: radius.lg, padding: 14, justifyContent: 'space-between' },
  catLabel: { fontFamily: fonts.bodyHeavy, fontSize: 16, color: colors.ink },
  catCount: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted, marginTop: 2 },
  trend: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.line },
  trendRank: { fontFamily: fonts.displayItalic, fontSize: 22, color: colors.laterite, width: 30 },
  trendTag: { fontFamily: fonts.bodyBold, fontSize: 15.5, color: colors.ink },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: space.xl, paddingVertical: 10 },
  smallBtn: { height: 32, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.ink, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  projectRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  projectImg: { width: 92, height: 92, borderRadius: radius.md, backgroundColor: colors.sunken },
  zaoki: {
    margin: space.xl,
    marginTop: 32,
    padding: space.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.forest,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  zaokiTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.paper, marginTop: 6 },
}));
