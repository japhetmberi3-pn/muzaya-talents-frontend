import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { appendFile, errorMessage, meApi } from '@/api';
import { useCategories } from '@/api/hooks';
import { Avatar, Button, Chip, Field, Tap, TopBar, Txt } from '@/components/ui';
import type { CategoryId, Me } from '@/data/types';
import { useApp, useMe } from '@/store/app-store';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

type ItemType = 'experiences' | 'education';

export default function EditProfile() {
  const { colors } = useTheme();
  const s = useS();
  const me = useMe();
  const { setMe } = useApp();
  const categories = useCategories();
  const [name, setName] = useState(me.name);
  const [headline, setHeadline] = useState(me.headline ?? '');
  const [bio, setBio] = useState(me.bio ?? '');
  const [city, setCity] = useState(me.city ?? '');
  const [country, setCountry] = useState(me.country ?? 'Congo');
  const [cat, setCat] = useState<CategoryId | null>(me.category);
  const [openToCollab, setOpen] = useState(!!me.openToCollab);
  const [skills, setSkills] = useState(me.skills ?? []);
  const [skill, setSkill] = useState('');
  const [link, setLink] = useState(me.links?.[0]?.url ?? '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'avatar' | 'cover' | null>(null);

  const save = async () => {
    setSaving(true);
    try {
      let updated: Me = await meApi.update({ name: name.trim(), headline: headline.trim(), bio: bio.trim(), city: city.trim(), country: country.trim() || 'Congo', category: cat, openToCollab });
      if (skills.join('|') !== (me.skills ?? []).join('|')) updated = await meApi.skills(skills);
      const current = me.links?.[0];
      const url = link.trim();
      if (url && url !== current?.url) {
        const label = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
        updated = current?.id ? await meApi.updateItem('links', current.id, { url, label }) : await meApi.addItem('links', { url, label });
      } else if (!url && current?.id) {
        updated = await meApi.removeItem('links', current.id);
      }
      setMe(updated);
      router.back();
    } catch (e) {
      Alert.alert('Profil non enregistré', errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const pick = async (kind: 'avatar' | 'cover') => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: kind === 'avatar' ? [1, 1] : [2, 1], quality: 0.85 });
    if (res.canceled) return;
    setUploading(kind);
    try {
      const form = new FormData();
      const a = res.assets[0];
      await appendFile(form, 'image', { uri: a.uri, name: a.fileName ?? undefined, mimeType: a.mimeType });
      setMe(await meApi.upload(kind, form));
    } catch (e) {
      Alert.alert('Photo non envoyée', errorMessage(e));
    } finally {
      setUploading(null);
    }
  };

  const addSkill = () => {
    const v = skill.trim();
    if (v && !skills.some((x) => x.toLowerCase() === v.toLowerCase())) setSkills([...skills, v]);
    setSkill('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar
        title="Modifier le profil"
        right={
          <Tap onPress={save} disabled={saving} style={{ paddingHorizontal: 8 }}>
            {saving ? <ActivityIndicator color={colors.laterite} /> : <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.laterite }}>Enregistrer</Text>}
          </Tap>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={{ height: 150, backgroundColor: colors.sunken }}>
          {me.cover ? <Image source={me.cover} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
          <Tap style={s.coverBtn} onPress={() => pick('cover')}>
            {uploading === 'cover' ? <ActivityIndicator size="small" color={colors.onMedia} /> : <Feather name="camera" size={14} color={colors.onMedia} />}
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.onMedia }}>Couverture</Text>
          </Tap>
        </View>
        <View style={{ paddingHorizontal: space.xl, marginTop: -40 }}>
          <Tap style={{ alignSelf: 'flex-start' }} onPress={() => pick('avatar')}>
            <View style={{ borderRadius: 50, borderWidth: 4, borderColor: colors.paper }}>
              <Avatar user={me} size={84} />
            </View>
            <View style={s.camera}>
              {uploading === 'avatar' ? <ActivityIndicator size="small" color={colors.paper} /> : <Feather name="camera" size={14} color={colors.paper} />}
            </View>
          </Tap>
        </View>

        <View style={{ padding: space.xl, gap: 18 }}>
          <Field label="Nom" value={name} onChangeText={setName} />
          <Field label="Ce que tu fais" value={headline} onChangeText={setHeadline} placeholder="Ex. : Chanteuse · Rumba congolaise" />
          <Field label="Biographie" value={bio} onChangeText={(t) => setBio(t.slice(0, 300))} multiline hint={`${bio.length}/300`} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Ville" value={city} onChangeText={setCity} style={{ flex: 1 }} />
            <Field label="Pays" value={country} onChangeText={setCountry} style={{ flex: 1 }} />
          </View>

          <View>
            <Txt v="label" style={{ marginBottom: 10 }}>Domaine principal</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {categories.map((c) => (
                <Chip key={c.id} label={c.short} active={cat === c.id} onPress={() => setCat(c.id)} />
              ))}
            </View>
          </View>

          <Chip label={openToCollab ? 'Ouvert·e aux collaborations' : 'Pas disponible pour collaborer'} icon={openToCollab ? 'check' : 'x'} active={openToCollab} tone="accent" onPress={() => setOpen(!openToCollab)} />

          <View>
            <Txt v="label" style={{ marginBottom: 10 }}>Compétences</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {skills.map((sk) => (
                <Chip key={sk} label={sk} icon="x" active onPress={() => setSkills(skills.filter((x) => x !== sk))} />
              ))}
              <TextInput
                value={skill}
                onChangeText={setSkill}
                onSubmitEditing={addSkill}
                onBlur={addSkill}
                placeholder="+ Ajouter"
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                submitBehavior="submit"
                style={s.skillInput}
              />
            </View>
          </View>

          <Items type="experiences" title="Expériences" />
          <Items type="education" title="Formation" />
          <Field label="Lien portfolio" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" placeholder="https://…" />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Expériences ou formations : liste, ajout et suppression (enregistrés immédiatement). */
function Items({ type, title }: { type: ItemType; title: string }) {
  const { colors } = useTheme();
  const s = useS();
  const me = useMe();
  const { setMe } = useApp();
  const items = type === 'experiences' ? me.experiences : me.education;
  const [adding, setAdding] = useState(false);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    try {
      const body = type === 'experiences'
        ? { role: a.trim(), org: b.trim(), startYear: Number(start), endYear: end ? Number(end) : null }
        : { degree: a.trim(), school: b.trim(), startYear: Number(start), endYear: end ? Number(end) : null };
      setMe(await meApi.addItem(type, body));
      setAdding(false);
      setA('');
      setB('');
      setStart('');
      setEnd('');
    } catch (e) {
      Alert.alert('Ajout impossible', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (id?: string) =>
    id &&
    Alert.alert('Retirer cet élément ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: () => meApi.removeItem(type, id).then(setMe, (e) => Alert.alert('Action impossible', errorMessage(e))) },
    ]);

  return (
    <View>
      <Txt v="label" style={{ marginBottom: 10 }}>{title}</Txt>
      <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
        {items.map((it, i) => (
          <View key={it.id ?? i} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderColor: colors.line }}>
            <View style={{ flex: 1 }}>
              <Txt v="h3" style={{ fontSize: 14.5 }}>{'role' in it ? it.role : it.degree}</Txt>
              <Txt v="meta">{'org' in it ? it.org : it.school} · {it.period}</Txt>
            </View>
            <Tap onPress={() => remove(it.id)} hitSlop={8}>
              <Feather name="trash-2" size={15} color={colors.muted} />
            </Tap>
          </View>
        ))}
        {adding ? (
          <View style={{ padding: 14, gap: 10 }}>
            <Field placeholder={type === 'experiences' ? 'Rôle (ex. Chanteuse principale)' : 'Diplôme'} value={a} onChangeText={setA} />
            <Field placeholder={type === 'experiences' ? 'Groupe, compagnie, label…' : 'École, conservatoire, atelier…'} value={b} onChangeText={setB} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field placeholder="Début (année)" keyboardType="number-pad" value={start} onChangeText={setStart} style={{ flex: 1 }} />
              <Field placeholder="Fin (vide = en cours)" keyboardType="number-pad" value={end} onChangeText={setEnd} style={{ flex: 1 }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label={busy ? 'Ajout…' : 'Ajouter'} size="sm" disabled={busy || !a.trim() || !b.trim() || start.length !== 4} onPress={add} />
              <Button label="Annuler" kind="ghost" size="sm" onPress={() => setAdding(false)} />
            </View>
          </View>
        ) : (
          <Tap style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14 }} onPress={() => setAdding(true)}>
            <Feather name="plus" size={16} color={colors.laterite} />
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.laterite }}>Ajouter</Text>
          </Tap>
        )}
      </View>
      <View style={s.spacer} />
    </View>
  );
}

const useS = makeStyles((colors) => ({
  coverBtn: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(16,14,10,0.6)', paddingHorizontal: 12, height: 32, borderRadius: 16 },
  skillInput: { height: 34, minWidth: 90, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.lineStrong, fontFamily: fonts.bodySemi, fontSize: 13.5, color: colors.ink },
  spacer: { height: 0 },
  camera: { position: 'absolute', right: 0, bottom: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.paper },
}));
