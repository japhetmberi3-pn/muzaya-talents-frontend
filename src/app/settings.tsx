import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { Tap, Toggle, TopBar, Txt } from '@/components/ui';
import { useQuery } from '@tanstack/react-query';
import { authApi, errorMessage, meApi } from '@/api';
import { type Settings, useApp } from '@/store/app-store';
import { fonts, makeStyles, palettes, radius, space, themeMeta, useTheme, type ThemePref } from '@/theme';

export default function SettingsScreen() {
  const { settings, updateSettings, signOut, me } = useApp();
  const blocked = useQuery({ queryKey: ['blocked'], queryFn: meApi.blocked });
  const verified = me?.phoneVerified ? 'Téléphone vérifié' : me?.emailVerified ? 'E-mail vérifié' : 'À vérifier';
  const { colors } = useTheme();
  const s = useS();
  const setNotif = (k: keyof Settings['notif'], v: boolean) => updateSettings({ notif: { ...settings.notif, [k]: v } });

  const logout = async () => {
    await signOut();
    router.replace('/(auth)/welcome');
  };

  const logoutAll = async () => {
    try {
      await authApi.logoutAll();
    } catch (e) {
      return Alert.alert('Action impossible', errorMessage(e));
    }
    await signOut({ remote: false });
    router.replace('/(auth)/welcome');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Paramètres" />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingTop: space.sm, gap: 26, paddingBottom: 60 }}>
        <Appearance />

        <Section title="Compte">
          <Link icon="user" label="Modifier le profil" onPress={() => router.push('/edit-profile')} />
          <Link icon="check-circle" label="Vérification du compte" value={verified} onPress={me?.emailVerified || me?.phoneVerified ? undefined : () => router.push('/(auth)/verify')} />
          <Link icon="lock" label="Changer de mot de passe" last onPress={() => router.push('/(auth)/forgot')} />
        </Section>

        <Section title="Données mobiles" note="Pensé pour les connexions limitées : les médias sont chargés seulement quand tu le demandes.">
          <Switch icon="wifi" label="Économie de données" value={settings.dataSaver} onChange={(v) => updateSettings({ dataSaver: v, autoplay: v ? false : settings.autoplay })} />
          <Switch icon="play-circle" label="Lecture automatique des vidéos" value={settings.autoplay} onChange={(v) => updateSettings({ autoplay: v })} />
          <View style={[s.row, { borderBottomWidth: 0, flexDirection: 'column', alignItems: 'stretch', gap: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Feather name="film" size={18} color={colors.inkSoft} />
              <Text style={s.label}>Qualité vidéo</Text>
            </View>
            <View style={s.seg}>
              {(
                [
                  ['auto', 'Auto'],
                  ['low', 'Économe'],
                  ['high', 'Haute'],
                ] as const
              ).map(([k, l]) => (
                <Tap key={k} onPress={() => updateSettings({ videoQuality: k })} scale={1} style={[s.segItem, settings.videoQuality === k && s.segOn]}>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13.5, color: settings.videoQuality === k ? colors.ink : colors.muted }}>{l}</Text>
                </Tap>
              ))}
            </View>
          </View>
        </Section>

        <Section title="Notifications">
          <Switch icon="user-plus" label="Nouveaux abonnés" value={settings.notif.follow} onChange={(v) => setNotif('follow', v)} />
          <Switch icon="heart" label="J’aime" value={settings.notif.like} onChange={(v) => setNotif('like', v)} />
          <Switch icon="message-circle" label="Commentaires et réponses" value={settings.notif.comment} onChange={(v) => setNotif('comment', v)} />
          <Switch icon="at-sign" label="Mentions" value={settings.notif.mention} onChange={(v) => setNotif('mention', v)} />
          <Switch icon="mail" label="Messages" value={settings.notif.message} onChange={(v) => setNotif('message', v)} />
          <Switch icon="users" label="Propositions de collaboration" value={settings.notif.collab} onChange={(v) => setNotif('collab', v)} last />
        </Section>

        <Section title="Confidentialité">
          <Switch icon="phone" label="Afficher mes coordonnées pro" value={settings.showContact} onChange={(v) => updateSettings({ showContact: v })} />
          <Link icon="slash" label="Comptes bloqués" value={String(blocked.data?.length ?? 0)} last onPress={() => router.push('/blocked')} />
        </Section>

        <Tap style={s.zaoki} onPress={() => Linking.openURL('https://zaoki.cg')}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.paper }}>Offres d’emploi et candidatures</Text>
            <Txt v="small" style={{ color: colors.paper, opacity: 0.75, marginTop: 2 }}>Rendez-vous sur ZAOKI</Txt>
          </View>
          <Feather name="arrow-up-right" size={20} color={colors.paper} />
        </Tap>

        <Section title="Sécurité">
          <Link icon="smartphone" label="Déconnecter tous les appareils" onPress={() => Alert.alert('Déconnexion', 'Tous les appareils seront déconnectés.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Confirmer', onPress: logoutAll }])} />
          <Link icon="log-out" label="Se déconnecter" onPress={logout} />
          <Link icon="trash-2" label="Supprimer mon compte" danger last onPress={() => router.push('/delete-account')} />
        </Section>

        <Txt v="meta" style={{ textAlign: 'center' }}>Muzaya Talents · version 1.0.0 (bêta)</Txt>
      </ScrollView>
    </View>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  const s = useS();
  return (
    <View>
      <Txt v="label" style={{ marginBottom: 8 }}>{title}</Txt>
      <View style={s.card}>{children}</View>
      {note && <Txt v="meta" style={{ marginTop: 8 }}>{note}</Txt>}
    </View>
  );
}

function Link({ icon, label, value, onPress, danger, last }: { icon: keyof typeof Feather.glyphMap; label: string; value?: string; onPress?: () => void; danger?: boolean; last?: boolean }) {
  const { colors } = useTheme();
  const s = useS();
  return (
    <Tap onPress={onPress} scale={0.99} style={[s.row, last && { borderBottomWidth: 0 }]}>
      <Feather name={icon} size={18} color={danger ? colors.danger : colors.inkSoft} />
      <Text style={[s.label, danger && { color: colors.danger }]}>{label}</Text>
      {value && <Txt v="meta">{value}</Txt>}
      {!danger && <Feather name="chevron-right" size={18} color={colors.faint} />}
    </Tap>
  );
}

function Switch({ icon, label, value, onChange, last }: { icon: keyof typeof Feather.glyphMap; label: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  const { colors } = useTheme();
  const s = useS();
  return (
    <View style={[s.row, last && { borderBottomWidth: 0 }]}>
      <Feather name={icon} size={18} color={colors.inkSoft} />
      <Text style={s.label}>{label}</Text>
      <Toggle value={value} onChange={onChange} />
    </View>
  );
}

const useS = makeStyles((colors) => ({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, borderBottomWidth: 1, borderColor: colors.line },
  label: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  seg: { flexDirection: 'row', backgroundColor: colors.sunken, borderRadius: radius.md, padding: 3 },
  segItem: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  segOn: { backgroundColor: colors.surface },
  zaoki: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: radius.lg, backgroundColor: colors.forest },
  themes: { flexDirection: 'row', gap: 10 },
  themeCard: { flex: 1, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surface, padding: 6, paddingBottom: 10, alignItems: 'center', gap: 8 },
  themeCardOn: { borderColor: colors.laterite },
  themeLabel: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.inkSoft },
  themeLabelOn: { color: colors.ink },
}));

/* ───────────────────────── Apparence ───────────────────────── */

const THEME_CHOICES: ThemePref[] = ['system', 'papier', 'nuit', 'foret'];

function Appearance() {
  const { pref, setPref, name } = useTheme();
  const s = useS();
  const current = pref === 'system' ? `Système · ${themeMeta[name].label}` : themeMeta[pref].hint;
  return (
    <View>
      <Txt v="label" style={{ marginBottom: 8 }}>Apparence</Txt>
      <View style={s.themes}>
        {THEME_CHOICES.map((p) => {
          const on = pref === p;
          return (
            <Tap key={p} onPress={() => setPref(p)} scale={0.96} style={[s.themeCard, on && s.themeCardOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              {p === 'system' ? (
                <View style={{ flexDirection: 'row', borderRadius: radius.md, overflow: 'hidden', alignSelf: 'stretch' }}>
                  <View style={{ flex: 1 }}><Swatch name="papier" half /></View>
                  <View style={{ flex: 1 }}><Swatch name="nuit" half /></View>
                </View>
              ) : (
                <Swatch name={p} />
              )}
              <Text style={[s.themeLabel, on && s.themeLabelOn]}>{p === 'system' ? 'Système' : themeMeta[p].label}</Text>
            </Tap>
          );
        })}
      </View>
      <Txt v="meta" style={{ marginTop: 8 }}>{current}</Txt>
    </View>
  );
}

/** Miniature d'un écran dans le thème donné : fond, carte, lignes de texte et accent. */
function Swatch({ name, half }: { name: keyof typeof palettes; half?: boolean }) {
  const c = palettes[name];
  return (
    <View style={{ alignSelf: 'stretch', height: 64, backgroundColor: c.paper, borderRadius: half ? 0 : radius.md, padding: 7, gap: 5 }}>
      <View style={{ height: 6, width: '70%', borderRadius: 3, backgroundColor: c.ink }} />
      <View style={{ flex: 1, borderRadius: 5, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 5, gap: 4 }}>
        <View style={{ height: 4, width: '80%', borderRadius: 2, backgroundColor: c.muted }} />
        <View style={{ height: 6, width: 18, borderRadius: 3, backgroundColor: c.laterite }} />
      </View>
    </View>
  );
}
