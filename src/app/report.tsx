import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { errorMessage, reportsApi, type ReportReason } from '@/api';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Button, Field, Tap, TopBar, Txt } from '@/components/ui';
import { fonts, radius, space, useTheme } from '@/theme';

const REASONS: [ReportReason, string][] = [
  ['scam', 'Contenu trompeur ou arnaque'],
  ['harassment', 'Harcèlement ou propos haineux'],
  ['nudity', 'Nudité ou contenu sexuel'],
  ['violence', 'Violence'],
  ['plagiarism', 'Plagiat : ce travail n’est pas le sien'],
  ['spam', 'Spam'],
  ['other', 'Autre'],
];

const SUBJECT = { post: 'cette publication', comment: 'ce commentaire', user: 'ce compte', message: 'ce message' } as const;

export default function Report() {
  const { colors } = useTheme();
  const { type = 'post', id = '' } = useLocalSearchParams<{ type?: keyof typeof SUBJECT; id?: string }>();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!reason || !id) return;
    setSending(true);
    try {
      await reportsApi.create(type, id, reason, details.trim() || undefined);
      setSent(true);
    } catch (e) {
      Alert.alert('Signalement non envoyé', errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  if (sent)
    return (
      <View style={{ flex: 1, backgroundColor: colors.paper }}>
        <TopBar />
        <View style={{ padding: space.xl, gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.forestSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Feather name="check" size={26} color={colors.forest} />
          </View>
          <Txt v="h1">Merci, c’est noté.</Txt>
          <Txt v="body">Notre équipe de modération examine chaque signalement. Tu seras notifié·e de la décision.</Txt>
          <Button label="Fermer" size="lg" full onPress={() => router.back()} style={{ marginTop: 10 }} />
        </View>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Signaler" />
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: 10, paddingBottom: 40 }}>
        <Txt v="h2" style={{ marginBottom: 8 }}>Pourquoi signales-tu {SUBJECT[type] ?? 'ce contenu'} ?</Txt>
        {REASONS.map(([r, label]) => (
          <Tap
            key={r}
            onPress={() => setReason(r)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.md, borderWidth: 1.5, borderColor: reason === r ? colors.ink : colors.line, backgroundColor: colors.surface }}
          >
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: reason === r ? colors.ink : colors.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
              {reason === r && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink }} />}
            </View>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink }}>{label}</Text>
          </Tap>
        ))}
        {reason && <Field label="Précisions (facultatif)" multiline placeholder="Aide la modération à comprendre…" value={details} onChangeText={setDetails} style={{ marginTop: 8 }} />}
        <Button label={sending ? 'Envoi…' : 'Envoyer le signalement'} size="lg" full disabled={!reason || sending} onPress={submit} style={{ marginTop: 10 }} />
      </ScrollView>
    </View>
  );
}
