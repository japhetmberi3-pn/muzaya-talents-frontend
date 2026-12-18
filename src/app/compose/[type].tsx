import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { appendFile, errorMessage, postsApi, usersApi } from '@/api';
import { useCategories } from '@/api/hooks';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Chip, Field, IconButton, Tap, Toggle, Txt } from '@/components/ui';
import type { ImagePickerAsset } from 'expo-image-picker';
import type { CategoryId, PostKind } from '@/data/types';
import { useApp, useMe } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

const TITLES: Record<PostKind, string> = {
  project: 'Nouveau projet',
  video: 'Nouvelle vidéo',
  images: 'Nouvelles photos',
  article: 'Nouvel article',
  collab: 'Demande de collaboration',
};

export default function Compose() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useS();
  const { type } = useLocalSearchParams<{ type: PostKind }>();
  const kind: PostKind = (type && type in TITLES ? type : 'images') as PostKind;
  const { addDraft } = useApp();
  const me = useMe();
  const qc = useQueryClient();
  const categories = useCategories();
  const following = useQuery({ queryKey: ['following', me.username], queryFn: () => usersApi.following(me.username), enabled: kind === 'project' });
  const [publishing, setPublishing] = useState(false);

  const [media, setMedia] = useState<ImagePickerAsset[]>([]);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const [category, setCategory] = useState<CategoryId>(me.category ?? me.interests?.[0] ?? 'autres');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [collabs, setCollabs] = useState<string[]>([]);
  const [lookingFor, setLookingFor] = useState('');
  const [remote, setRemote] = useState(true);

  const needsMedia = kind === 'images' || kind === 'project';
  const canPublish =
    kind === 'article' ? title.length > 3 && text.length > 10 : kind === 'collab' ? lookingFor.length > 2 && text.length > 5 : kind === 'project' ? title.length > 2 && media.length > 0 : media.length > 0;

  /** Galerie du téléphone : photos (10 max) ou une vidéo. */
  const pickMedia = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: kind === 'video' ? ['videos'] : ['images'],
      allowsMultipleSelection: kind !== 'video',
      selectionLimit: kind === 'video' ? 1 : 10 - media.length,
      quality: 0.85,
      videoMaxDuration: 180,
    });
    if (res.canceled) return;
    setMedia((m) => (kind === 'video' ? res.assets.slice(0, 1) : [...m, ...res.assets].slice(0, 10)));
  };

  const publish = async () => {
    setPublishing(true);
    try {
      const form = new FormData();
      form.append('kind', kind);
      form.append('category', category);
      if (title.trim()) form.append('title', title.trim());
      if (kind === 'article') form.append('body', text.trim());
      else if (text.trim()) form.append('text', text.trim());
      if (kind === 'article') form.append('text', text.trim().split('\n')[0].slice(0, 280));
      tags.split(/[\s,]+/).map((t) => t.replace('#', '')).filter(Boolean).forEach((t) => form.append('hashtags[]', t));
      skills.forEach((sk) => form.append('skills[]', sk));
      collabs.forEach((id) => form.append('collaborators[]', id));
      if (kind === 'collab') {
        form.append('lookingFor', lookingFor.trim());
        form.append('location', `${me.city || 'Congo'}${remote ? ' · à distance possible' : ' · sur place'}`);
        form.append('deadline', 'Ouvert');
        form.append('isRemote', remote ? '1' : '0');
      }
      for (const m of media) {
        await appendFile(form, 'media[]', { uri: m.uri, name: m.fileName ?? undefined, mimeType: m.mimeType });
      }
      const post = await postsApi.create(form);
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['userPosts', me.username] });
      if (post.status === 'processing') Alert.alert('Publication en préparation', 'Tes médias sont en cours d’optimisation. Ta publication apparaîtra dans quelques instants.');
      router.replace('/(tabs)');
    } catch (e: any) {
      if (e?.code === 'contact_unverified') {
        Alert.alert('Compte à vérifier', errorMessage(e), [
          { text: 'Plus tard', style: 'cancel' },
          { text: 'Vérifier', onPress: () => router.push('/(auth)/verify') },
        ]);
      } else if (e?.isNetwork) {
        addDraft({ kind, title: title || text.slice(0, 50) || lookingFor });
        Alert.alert('Pas de connexion', 'Ta publication est gardée dans tes brouillons.');
      } else {
        Alert.alert('Publication impossible', errorMessage(e));
      }
    } finally {
      setPublishing(false);
    }
  };

  const saveDraft = () => {
    addDraft({ kind, title: title || text.slice(0, 50) || lookingFor });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.top, { paddingTop: insets.top + 4 }]}>
        <IconButton name="x" onPress={() => router.back()} />
        <Text style={s.topTitle}>{TITLES[kind]}</Text>
        <Tap onPress={publish} disabled={!canPublish || publishing} style={[s.publish, (!canPublish || publishing) && { opacity: 0.35 }]}>
          {publishing ? <ActivityIndicator size="small" color={colors.onAccent} /> : <Text style={s.publishText}>Publier</Text>}
        </Tap>
      </View>

      <ScrollView contentContainerStyle={{ padding: space.xl, gap: 22, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        {/* Auteur */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar user={me} size={38} />
          <View>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14.5, color: colors.ink }}>{me.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Feather name="globe" size={11} color={colors.muted} />
              <Txt v="meta">Public</Txt>
            </View>
          </View>
        </View>

        {/* Médias */}
        {kind === 'video' && (
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Tap onPress={pickMedia} style={[s.videoTile, { alignItems: 'center', justifyContent: 'center' }]}>
              <Feather name={media[0] ? 'film' : 'plus'} size={24} color={colors.onMedia} />
              {media[0]?.duration ? (
                <View style={s.videoBadge}>
                  <Feather name="video" size={12} color={colors.onMedia} />
                  <Text style={{ color: colors.onMedia, fontFamily: fonts.bodyBold, fontSize: 11 }}>
                    {Math.floor(media[0].duration / 60000)}:{String(Math.round((media[0].duration % 60000) / 1000)).padStart(2, '0')}
                  </Text>
                </View>
              ) : null}
            </Tap>
            <View style={{ flex: 1, gap: 10, justifyContent: 'center' }}>
              <Txt v="h3">{media[0] ? media[0].fileName ?? 'Vidéo sélectionnée' : 'Aucune vidéo'}</Txt>
              <Txt v="meta">
                {media[0]?.fileSize ? `${(media[0].fileSize / 1_048_576).toFixed(1).replace('.', ',')} Mo · ` : ''}Format vertical conseillé, 3 minutes maximum. Elle sera optimisée pour les connexions lentes.
              </Txt>
              <Tap style={s.ghostBtn} onPress={pickMedia}>
                <Feather name="video" size={14} color={colors.ink} />
                <Text style={s.ghostBtnText}>{media[0] ? 'Changer de vidéo' : 'Choisir une vidéo'}</Text>
              </Tap>
            </View>
          </View>
        )}
        {needsMedia && (
          <View>
            <Txt v="label" style={{ marginBottom: 10 }}>Médias · {media.length}/10</Txt>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Tap onPress={pickMedia} style={s.addTile} disabled={media.length >= 10}>
                <Feather name="plus" size={22} color={colors.inkSoft} />
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: colors.muted, marginTop: 4 }}>Ajouter</Text>
              </Tap>
              {media.map((m, i) => (
                <View key={m.uri} style={s.mediaTile}>
                  <Image source={m.uri} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <Tap onPress={() => setMedia((list) => list.filter((x) => x.uri !== m.uri))} style={s.removeMedia} hitSlop={6}>
                    <Feather name="x" size={12} color={colors.onMedia} />
                  </Tap>
                  {i === 0 && (
                    <View style={s.coverBadge}>
                      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 10, color: colors.ink }}>Couverture</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Collaboration */}
        {kind === 'collab' && (
          <>
            <Field label="Je recherche" placeholder="Ex. : beatmaker, choriste, photographe de plateau…" value={lookingFor} onChangeText={setLookingFor} />
            <View style={s.switchRow}>
              <View style={{ flex: 1 }}>
                <Txt v="h3">À distance possible</Txt>
                <Txt v="meta">Sinon, sur place à {me.city}</Txt>
              </View>
              <Toggle value={remote} onChange={setRemote} />
            </View>
          </>
        )}

        {/* Titre */}
        {(kind === 'article' || kind === 'project') && (
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={kind === 'article' ? 'Titre de l’article' : 'Nom du projet'}
            placeholderTextColor={colors.faint}
            multiline
            style={s.bigTitle}
          />
        )}

        {/* Barre de mise en forme (articles) */}
        {kind === 'article' && (
          <View style={s.toolbar}>
            {(['bold', 'italic', 'type', 'list', 'link', 'image'] as const).map((n) => (
              <Tap key={n} style={s.toolBtn} scale={0.9}>
                <Feather name={n} size={17} color={colors.inkSoft} />
              </Tap>
            ))}
          </View>
        )}

        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={
            kind === 'article'
              ? 'Commence à écrire…'
              : kind === 'project'
                ? 'Raconte le projet : le besoin, ta démarche, le résultat.'
                : kind === 'collab'
                  ? 'Décris la mission, la durée, la rémunération éventuelle…'
                  : 'Ajoute une description…'
          }
          placeholderTextColor={colors.faint}
          multiline
          style={[s.body, kind === 'article' && { minHeight: 220, fontFamily: fonts.bodyRegular, fontSize: 17, lineHeight: 27 }]}
        />

        {/* Compétences + collaborateurs (projet) */}
        {kind === 'project' && (
          <>
            <View>
              <Txt v="label" style={{ marginBottom: 10 }}>Compétences mobilisées</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {skills.map((sk) => (
                  <Chip key={sk} label={sk} active icon="x" onPress={() => setSkills(skills.filter((x) => x !== sk))} />
                ))}
                <TextInput
                  value={skillInput}
                  onChangeText={setSkillInput}
                  onSubmitEditing={() => {
                    if (skillInput.trim()) setSkills([...skills, skillInput.trim()]);
                    setSkillInput('');
                  }}
                  placeholder="+ Ajouter"
                  placeholderTextColor={colors.muted}
                  style={s.skillInput}
                  returnKeyType="done"
                  submitBehavior="submit"
                />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {me.skills
                  .filter((sk) => !skills.includes(sk))
                  .map((sk) => (
                    <Tap key={sk} onPress={() => setSkills([...skills, sk])}>
                      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12.5, color: colors.river }}>+ {sk}</Text>
                    </Tap>
                  ))}
              </View>
            </View>
            <View>
              <Txt v="label" style={{ marginBottom: 10 }}>Collaborateurs du projet</Txt>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
                {following.isLoading && <ActivityIndicator color={colors.laterite} />}
                {!following.isLoading && !following.data?.data.length && (
                  <Txt v="meta">Suis des talents pour pouvoir les citer comme collaborateurs.</Txt>
                )}
                {(following.data?.data ?? [])
                  .slice(0, 20)
                  .map((u) => {
                    const on = collabs.includes(u.id);
                    return (
                      <Tap key={u.id} onPress={() => setCollabs(on ? collabs.filter((x) => x !== u.id) : [...collabs, u.id])} style={{ alignItems: 'center', width: 62 }}>
                        <View style={{ borderRadius: 30, borderWidth: 2, borderColor: on ? colors.laterite : 'transparent', padding: 2 }}>
                          <Avatar user={u} size={46} />
                        </View>
                        {on && (
                          <View style={s.check}>
                            <Feather name="check" size={10} color={colors.onAccent} />
                          </View>
                        )}
                        <Text numberOfLines={1} style={{ fontFamily: fonts.bodySemi, fontSize: 11.5, color: colors.inkSoft, marginTop: 4 }}>
                          {u.name.split(' ')[0]}
                        </Text>
                      </Tap>
                    );
                  })}
              </ScrollView>
            </View>
          </>
        )}

        {/* Domaine */}
        <View>
          <Txt v="label" style={{ marginBottom: 10 }}>Domaine</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {categories.map((c) => (
              <Chip key={c.id} label={c.short} active={category === c.id} onPress={() => setCategory(c.id)} />
            ))}
          </View>
        </View>

        {kind !== 'collab' && <Field label="Hashtags" placeholder="#chantier #brazzaville" value={tags} onChangeText={setTags} autoCapitalize="none" />}

        <Tap onPress={saveDraft} style={s.draftBtn}>
          <Feather name="save" size={16} color={colors.inkSoft} />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.inkSoft }}>Enregistrer en brouillon</Text>
        </Tap>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useS = makeStyles((colors) => ({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingBottom: 8, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  topTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  publish: { height: 36, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.laterite, justifyContent: 'center' },
  publishText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.onAccent },
  videoTile: { width: 110, aspectRatio: 9 / 16, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sunken },
  videoBadge: { position: 'absolute', bottom: 6, left: 6, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(26,23,18,0.7)', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  ghostBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 12, height: 34, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.lineStrong },
  ghostBtnText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  addTile: { width: 96, height: 120, borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  mediaTile: { width: 96, height: 120, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sunken },
  removeMedia: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(26,23,18,0.75)', alignItems: 'center', justifyContent: 'center' },
  coverBadge: { position: 'absolute', bottom: 6, left: 6, backgroundColor: colors.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  bigTitle: { fontFamily: fonts.display, fontSize: 28, lineHeight: 33, color: colors.ink, padding: 0 },
  toolbar: { flexDirection: 'row', gap: 4, paddingVertical: 4, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  toolBtn: { width: 40, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  body: { minHeight: 110, fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink, textAlignVertical: 'top', padding: 0 },
  skillInput: { height: 34, minWidth: 90, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.lineStrong, fontFamily: fonts.bodySemi, fontSize: 13.5, color: colors.ink },
  check: { position: 'absolute', top: 0, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.laterite, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.paper },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  draftBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: radius.pill, backgroundColor: colors.sunken },
}));
