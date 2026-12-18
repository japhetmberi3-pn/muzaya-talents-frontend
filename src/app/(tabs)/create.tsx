import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tap, Txt } from '@/components/ui';
import type { PostKind } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme, type Palette } from '@/theme';

const COMPOSE_OPTIONS: { kind: PostKind; title: string; desc: string; icon: keyof typeof Feather.glyphMap; tint: keyof Palette; soft: keyof Palette }[] = [
  { kind: 'project', title: 'Un projet', desc: 'Un album, une expo, un spectacle, un film… avec photos et collaborateurs.', icon: 'award', tint: 'laterite', soft: 'lateriteSoft' },
  { kind: 'video', title: 'Une vidéo', desc: 'Format vertical, jusqu’à 3 minutes.', icon: 'video', tint: 'ink', soft: 'sunken' },
  { kind: 'images', title: 'Des photos', desc: 'Jusqu’à 10 images, compressées automatiquement.', icon: 'image', tint: 'river', soft: 'riverSoft' },
  { kind: 'article', title: 'Un article', desc: 'Partage ton savoir, avec titre et mise en forme.', icon: 'file-text', tint: 'forest', soft: 'forestSoft' },
  { kind: 'collab', title: 'Une demande de collaboration', desc: 'Trouve un beatmaker, une danseuse, un photographe pour ton projet.', icon: 'users', tint: 'ochreInk', soft: 'ochreSoft' },
];

const kindName: Record<PostKind, string> = { project: 'Projet', video: 'Vidéo', images: 'Photos', article: 'Article', collab: 'Collaboration' };

export default function Create() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useS();
  const { drafts } = useApp();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.paper }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 40 }}>
      <View style={{ paddingHorizontal: space.xl }}>
        <Txt v="display">Publier</Txt>
        <Txt v="body" style={{ marginTop: 6 }}>Qu’est-ce que tu veux montrer aujourd’hui ?</Txt>
      </View>

      <View style={{ paddingHorizontal: space.xl, marginTop: 24, gap: 10 }}>
        {COMPOSE_OPTIONS.map((o, i) => (
          <Tap key={o.kind} onPress={() => router.push(`/compose/${o.kind}`)} style={[s.option, i === 0 && s.optionFeatured]}>
            <View style={[s.optionIcon, { backgroundColor: i === 0 ? colors.laterite : colors[o.soft] }]}>
              <Feather name={o.icon} size={21} color={i === 0 ? colors.onAccent : colors[o.tint]} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.optionTitle, i === 0 && { color: colors.paper }]}>{o.title}</Text>
              <Txt v="small" style={i === 0 ? { color: colors.paper, opacity: 0.72 } : { color: colors.muted }}>{o.desc}</Txt>
            </View>
            <Feather name="chevron-right" size={20} color={i === 0 ? colors.paper : colors.faint} />
          </Tap>
        ))}
      </View>

      <View style={{ paddingHorizontal: space.xl, marginTop: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <Txt v="h2">Brouillons</Txt>
          <Txt v="meta">{drafts.length}</Txt>
        </View>
        {drafts.map((d) => (
          <Tap key={d.id} onPress={() => router.push(`/compose/${d.kind}`)} style={s.draft} scale={0.99}>
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontSize: 10 }}>{kindName[d.kind]}</Txt>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink, marginTop: 3 }} numberOfLines={1}>{d.title || 'Sans titre'}</Text>
              <Txt v="meta" style={{ marginTop: 2 }}>Enregistré {d.savedAt}</Txt>
            </View>
            <Feather name="edit-3" size={18} color={colors.muted} />
          </Tap>
        ))}
        <View style={s.offline}>
          <Feather name="cloud-off" size={16} color={colors.muted} />
          <Txt v="small" style={{ flex: 1, color: colors.muted }}>
            Pas de réseau ? Rédige quand même : ta publication partira dès que la connexion revient.
          </Txt>
        </View>
      </View>
    </ScrollView>
  );
}

const useS = makeStyles((colors) => ({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  optionFeatured: { backgroundColor: colors.ink, borderColor: colors.ink, paddingVertical: 18 },
  optionIcon: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  optionTitle: { fontFamily: fonts.bodyBold, fontSize: 15.5, color: colors.ink },
  draft: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderColor: colors.line },
  offline: { flexDirection: 'row', gap: 10, marginTop: 16, padding: 14, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.lineStrong },
}));
