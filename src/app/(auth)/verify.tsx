import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { authApi, errorMessage } from '@/api';
import { CodeInput } from '@/components/CodeInput';
import { Button, TopBar, Txt } from '@/components/ui';
import { useApp } from '@/store/app-store';
import { space, useTheme } from '@/theme';

/** Vérifier son compte plus tard (bandeau du fil, erreur « contact non vérifié »). */
export default function Verify() {
  const { colors } = useTheme();
  const { me, setMe } = useApp();
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const destination = sent ?? me?.phone ?? me?.email ?? '';

  const send = async () => {
    setError(null);
    try {
      const r = await authApi.resendCode();
      setSent(r.sentTo ?? destination);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const verify = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await authApi.verify(code);
      setMe(r.user);
      router.back();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Vérification" />
      <View style={{ padding: space.xl, gap: 18 }}>
        <Txt v="h1">Vérifie ton compte</Txt>
        {sent ? (
          <>
            <Txt v="body">Saisis le code à 6 chiffres envoyé à {destination}.</Txt>
            <CodeInput value={code} onChange={setCode} onResend={send} />
            {error && <Txt v="small" style={{ color: colors.danger }}>{error}</Txt>}
            <Button label={loading ? 'Vérification…' : 'Vérifier'} size="lg" full disabled={code.length < 6 || loading} onPress={verify} />
          </>
        ) : (
          <>
            <Txt v="body">Nous allons envoyer un code à {destination}. Une fois vérifié, tu pourras publier, commenter et écrire des messages.</Txt>
            {error && <Txt v="small" style={{ color: colors.danger }}>{error}</Txt>}
            <Button label="Recevoir le code" size="lg" full onPress={send} />
          </>
        )}
      </View>
    </View>
  );
}
