import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { authApi, errorMessage } from '@/api';
import { MethodSwitch, PhoneField } from '@/components/auth';
import { Button, Field, Rule, Tap, TopBar, Txt } from '@/components/ui';
import { useApp } from '@/store/app-store';
import { fonts, radius, space, useTheme } from '@/theme';

export default function Login() {
  const { colors } = useTheme();
  const { signIn } = useApp();
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [id, setId] = useState('');
  const [pwd, setPwd] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!id.trim() || !pwd) return setError('Renseigne ton identifiant et ton mot de passe.');
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.login(method === 'phone' ? id : id.trim(), pwd);
      await signIn(res.token, res.user);
      router.replace('/(tabs)');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingTop: space.md, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ marginBottom: 8 }}>
          <Txt v="display">Bon retour.</Txt>
          <Txt v="body" style={{ marginTop: 8 }}>Connecte-toi pour retrouver ton réseau et tes conversations.</Txt>
        </View>

        <MethodSwitch value={method} onChange={setMethod} />

        {method === 'email' ? (
          <Field label="E-mail ou nom d’utilisateur" placeholder="toi@exemple.cg" keyboardType="email-address" autoCapitalize="none" value={id} onChangeText={setId} />
        ) : (
          <PhoneField value={id} onChange={setId} />
        )}
        <Field label="Mot de passe" placeholder="••••••••" secureTextEntry value={pwd} onChangeText={setPwd} />

        <Tap onPress={() => router.push('/(auth)/forgot')} style={{ alignSelf: 'flex-end', marginTop: -6 }}>
          <Text style={{ fontFamily: fonts.bodyBold, color: colors.laterite, fontSize: 14 }}>Mot de passe oublié ?</Text>
        </Tap>

        {error && <Txt v="small" style={{ color: colors.danger, marginTop: -6 }}>{error}</Txt>}
        <Button label={loading ? 'Connexion…' : 'Se connecter'} size="lg" full onPress={submit} disabled={loading} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 }}>
          <Rule style={{ flex: 1 }} />
          <Txt v="meta">ou</Txt>
          <Rule style={{ flex: 1 }} />
        </View>

        <Tap
          onPress={() => Alert.alert('Bientôt disponible', 'La connexion avec Google arrivera dans une prochaine version.')}
          style={{
            height: 54,
            borderRadius: radius.pill,
            borderWidth: 1.5,
            borderColor: colors.lineStrong,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            backgroundColor: colors.surface,
          }}
        >
          <Text style={{ fontFamily: fonts.bodyHeavy, fontSize: 18, color: '#4285F4' }}>G</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink }}>Continuer avec Google</Text>
        </Tap>

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          <Txt v="small">Pas encore de compte ?</Txt>
          <Tap onPress={() => router.replace('/(auth)/register')}>
            <Text style={{ fontFamily: fonts.bodyBold, color: colors.ink, fontSize: 13, textDecorationLine: 'underline' }}>Créer un compte</Text>
          </Tap>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
