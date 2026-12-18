import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { authApi, errorMessage } from '@/api';
import { CodeInput } from '@/components/CodeInput';
import { useApp } from '@/store/app-store';
import { MethodSwitch, PhoneField } from '@/components/auth';
import { Button, Field, Tap, TopBar, Txt } from '@/components/ui';
import type { AccountType } from '@/data/types';
import { fonts, radius, space, useTheme } from '@/theme';

const STEPS = ['Type de compte', 'Identité', 'Vérification'];

export default function Register() {
  const { colors } = useTheme();
  const [step, setStep] = useState(0);
  const [type, setType] = useState<AccountType>('individual');
  const [method, setMethod] = useState<'email' | 'phone'>('phone');
  const [contact, setContact] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { signIn, setMe } = useApp();

  const next = async () => {
    setError(null);
    if (step === 0) return setStep(1);
    setLoading(true);
    try {
      if (step === 1) {
        // Création du compte : l'API envoie le code par SMS ou e-mail.
        const res = await authApi.register({
          type,
          name: name.trim(),
          username,
          password,
          ...(method === 'phone' ? { phone: contact } : { email: contact.trim() }),
        });
        await signIn(res.token, res.user);
        setSentTo(res.verificationSentTo ?? contact);
        setStep(2);
      } else {
        const res = await authApi.verify(code);
        setMe(res.user);
        router.replace('/(auth)/interests');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar
        title={`Étape ${step + 1} sur 3`}
        right={step === 1 ? <Tap onPress={() => setStep(step - 1)}><Text style={{ fontFamily: fonts.bodyBold, color: colors.muted, fontSize: 14, paddingRight: 6 }}>Retour</Text></Tap> : null}
      />
      {/* Progression */}
      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: space.xl, marginTop: 4 }}>
        {STEPS.map((_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? colors.ink : colors.line }} />
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: space.xl, gap: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <>
            <View>
              <Txt v="h1">Qui rejoint Muzaya ?</Txt>
              <Txt v="body" style={{ marginTop: 8 }}>Tu pourras compléter ton profil plus tard.</Txt>
            </View>
            <TypeCard
              active={type === 'individual'}
              onPress={() => setType('individual')}
              icon="user"
              title="Moi, à titre individuel"
              desc="Étudiant·e, professionnel·le, artiste, indépendant·e. Présente ton travail et développe ton réseau."
            />
            <TypeCard
              active={type === 'company'}
              onPress={() => setType('company')}
              icon="briefcase"
              title="Une entreprise ou organisation"
              desc="Label, galerie, studio, compagnie, festival. Présentez vos projets et repérez des artistes."
            />
          </>
        )}

        {step === 1 && (
          <>
            <View>
              <Txt v="h1">{type === 'company' ? 'Votre organisation' : 'Faisons connaissance'}</Txt>
              <Txt v="body" style={{ marginTop: 8 }}>Ton nom d’utilisateur est unique et apparaîtra sur ton profil public.</Txt>
            </View>
            <Field
              label={type === 'company' ? 'Nom de l’organisation' : 'Nom complet ou nom professionnel'}
              placeholder={type === 'company' ? 'Mwinda Studio' : 'Grâce Mabiala'}
              value={name}
              onChangeText={setName}
            />
            <View>
              <Txt v="label" style={{ marginBottom: 8 }}>Nom d’utilisateur</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface, paddingLeft: 16, height: 52 }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15.5, color: colors.muted }}>@</Text>
                <TextInput
                  value={username}
                  onChangeText={(t) => setUsername(t.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                  placeholder="grace.mabiala"
                  placeholderTextColor={colors.faint}
                  autoCapitalize="none"
                  style={{ flex: 1, height: '100%', fontFamily: fonts.body, fontSize: 15.5, color: colors.ink, paddingHorizontal: 4 }}
                />
              </View>
            </View>
            <MethodSwitch value={method} onChange={setMethod} />
            {method === 'phone' ? (
              <PhoneField value={contact} onChange={setContact} />
            ) : (
              <Field label="Adresse e-mail" placeholder="toi@exemple.cg" autoCapitalize="none" keyboardType="email-address" value={contact} onChangeText={setContact} />
            )}
            <Field label="Mot de passe" placeholder="8 caractères minimum" secureTextEntry value={password} onChangeText={setPassword} hint="Au moins 8 caractères, dont un chiffre." />
          </>
        )}

        {step === 2 && (
          <>
            <View>
              <Txt v="h1">Code de vérification</Txt>
              <Txt v="body" style={{ marginTop: 8 }}>
                Nous avons envoyé un code à 6 chiffres {method === 'phone' ? 'par SMS au ' : 'à '}
                <Text style={{ fontFamily: fonts.bodyBold, color: colors.ink }}>{sentTo ?? contact}</Text>.
              </Txt>
            </View>
            <CodeInput value={code} onChange={setCode} onResend={() => authApi.resendCode().catch((e) => setError(errorMessage(e)))} />
          </>
        )}

        {error && <Txt v="small" style={{ color: colors.danger }}>{error}</Txt>}
        <Button
          label={loading ? 'Un instant…' : step === 2 ? 'Vérifier' : step === 1 ? 'Créer mon compte' : 'Continuer'}
          size="lg"
          full
          onPress={next}
          disabled={loading || (step === 2 && code.length < 6) || (step === 1 && (name.trim().length < 2 || username.length < 3 || !contact.trim() || password.length < 8))}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TypeCard({ active, onPress, icon, title, desc }: { active: boolean; onPress: () => void; icon: keyof typeof Feather.glyphMap; title: string; desc: string }) {
  const { colors } = useTheme();
  return (
    <Tap
      onPress={onPress}
      style={{
        flexDirection: 'row',
        gap: 14,
        padding: space.lg,
        borderRadius: radius.lg,
        borderWidth: 2,
        borderColor: active ? colors.ink : colors.line,
        backgroundColor: active ? colors.surface : 'transparent',
      }}
    >
      <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: active ? colors.ink : colors.sunken, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={icon} size={20} color={active ? colors.paper : colors.inkSoft} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt v="h3">{title}</Txt>
        <Txt v="small" style={{ color: colors.muted }}>{desc}</Txt>
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: active ? colors.ink : colors.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
        {active && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink }} />}
      </View>
    </Tap>
  );
}
