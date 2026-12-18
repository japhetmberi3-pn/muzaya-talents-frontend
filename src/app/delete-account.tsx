import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { authApi, errorMessage } from '@/api';
import { Button, Field, TopBar, Txt } from '@/components/ui';
import { useApp } from '@/store/app-store';
import { space, useTheme } from '@/theme';

/** Suppression du compte (§3.1) : confirmation par mot de passe. */
export default function DeleteAccount() {
  const { colors } = useTheme();
  const { signOut } = useApp();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const remove = async () => {
    setLoading(true);
    setError(null);
    try {
      await authApi.deleteAccount(password);
      await signOut({ remote: false });
      router.replace('/(auth)/welcome');
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <TopBar title="Supprimer mon compte" />
      <View style={{ padding: space.xl, gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.lateriteSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="alert-triangle" size={24} color={colors.danger} />
        </View>
        <Txt v="h1">C’est définitif.</Txt>
        <Txt v="body">
          Ton profil, tes publications, leurs photos et vidéos seront supprimés. Tes conversations ne seront plus accessibles. Cette action ne peut pas être annulée.
        </Txt>
        <Field label="Mot de passe" placeholder="Confirme avec ton mot de passe" secureTextEntry value={password} onChangeText={setPassword} />
        {error && <Txt v="small" style={{ color: colors.danger }}>{error}</Txt>}
        <Button label={loading ? 'Suppression…' : 'Supprimer définitivement'} kind="accent" size="lg" full disabled={!password || loading} onPress={remove} />
        <Button label="Annuler" kind="ghost" full onPress={() => router.back()} />
      </View>
    </View>
  );
}
