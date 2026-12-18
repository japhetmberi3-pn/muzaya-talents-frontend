import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { authApi, errorMessage } from '@/api';
import { CodeInput } from '@/components/CodeInput';
import { Button, Field, TopBar, Txt } from '@/components/ui';
import { space, useTheme } from '@/theme';

/** Mot de passe oublié : code reçu par SMS ou e-mail, puis nouveau mot de passe. */
export default function Forgot() {
  const { colors } = useTheme();
  const [step, setStep] = useState<'login' | 'code' | 'done'>('login');
  const [login, setLogin] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setLoading(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: 18 }} keyboardShouldPersistTaps="handled">
        {step === 'done' ? (
          <>
            <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.forestSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="check" size={24} color={colors.forest} />
            </View>
            <Txt v="h1">Mot de passe modifié</Txt>
            <Txt v="body">Tous tes appareils ont été déconnectés. Connecte-toi avec ton nouveau mot de passe.</Txt>
            <Button label="Se connecter" size="lg" full onPress={() => router.replace('/(auth)/login')} />
          </>
        ) : step === 'code' ? (
          <>
            <Txt v="h1">Nouveau mot de passe</Txt>
            <Txt v="body">Si un compte existe pour « {login} », tu as reçu un code à 6 chiffres. Il expire dans 10 minutes.</Txt>
            <CodeInput value={code} onChange={setCode} onResend={() => authApi.forgotPassword(login)} />
            <Field label="Nouveau mot de passe" placeholder="8 caractères minimum" secureTextEntry value={password} onChangeText={setPassword} hint="Au moins 8 caractères, dont un chiffre." />
            {error && <Txt v="small" style={{ color: colors.danger }}>{error}</Txt>}
            <Button
              label={loading ? 'Un instant…' : 'Changer le mot de passe'}
              size="lg"
              full
              disabled={loading || code.length < 6 || password.length < 8}
              onPress={() => run(async () => {
                await authApi.resetPassword(login, code, password);
                setStep('done');
              })}
            />
          </>
        ) : (
          <>
            <Txt v="h1">Mot de passe oublié</Txt>
            <Txt v="body">Indique l’e-mail, le numéro ou le nom d’utilisateur de ton compte.</Txt>
            <Field label="E-mail, téléphone ou nom d’utilisateur" placeholder="toi@exemple.cg ou 06 123 45 67" autoCapitalize="none" value={login} onChangeText={setLogin} />
            {error && <Txt v="small" style={{ color: colors.danger }}>{error}</Txt>}
            <Button
              label={loading ? 'Envoi…' : 'Recevoir un code'}
              size="lg"
              full
              disabled={loading || !login.trim()}
              onPress={() => run(async () => {
                await authApi.forgotPassword(login.trim());
                setStep('code');
              })}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
