import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Tap, Txt } from '@/components/ui';
import { errorMessage } from '@/api';
import { useCategories } from '@/api/hooks';
import type { CategoryId } from '@/data/types';
import { useApp } from '@/store/app-store';
import { fonts, radius, space, useTheme } from '@/theme';

export default function Interests() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { interests: saved, setInterests } = useApp();
  const categories = useCategories();
  const [interests, setLocal] = useState<CategoryId[]>(saved);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const toggle = (id: CategoryId) =>
    setLocal(interests.includes(id) ? interests.filter((x) => x !== id) : [...interests, id]);

  const finish = async () => {
    setLoading(true);
    setError(null);
    try {
      await setInterests(interests);
      router.replace('/(tabs)');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, paddingTop: insets.top + 20 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 140 }}>
        <Txt v="label" style={{ color: colors.laterite }}>Dernière étape</Txt>
        <Txt v="h1" style={{ marginTop: 8 }}>Quels arts veux-tu suivre ?</Txt>
        <Txt v="body" style={{ marginTop: 8, marginBottom: 24 }}>
          Choisis-en au moins trois. Ton fil « Pour toi » s’en servira pour démarrer.
        </Txt>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {categories.map((c) => {
            const on = interests.includes(c.id);
            return (
              <Tap
                key={c.id}
                onPress={() => toggle(c.id)}
                style={{
                  width: '48.4%',
                  padding: 14,
                  minHeight: 104,
                  borderRadius: radius.lg,
                  borderWidth: 2,
                  borderColor: on ? colors[c.tint] : colors.line,
                  backgroundColor: on ? colors[c.soft] : colors.surface,
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Feather name={c.icon as keyof typeof Feather.glyphMap} size={22} color={on ? colors[c.tint] : colors.inkSoft} />
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      backgroundColor: on ? colors[c.tint] : 'transparent',
                      borderWidth: on ? 0 : 1.5,
                      borderColor: colors.lineStrong,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {on && <Feather name="check" size={14} color={colors.paper} />}
                  </View>
                </View>
                <View>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink }}>{c.label}</Text>
                  {c.talents > 0 && <Txt v="meta">{c.talents.toLocaleString('fr-FR')} talent{c.talents > 1 ? 's' : ''}</Txt>}
                </View>
              </Tap>
            );
          })}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.xl, paddingBottom: insets.bottom + 16, backgroundColor: colors.paper, borderTopWidth: 1, borderColor: colors.line }}>
        {error && <Txt v="small" style={{ color: colors.danger, marginBottom: 10 }}>{error}</Txt>}
        <Button
          label={loading ? 'Un instant…' : interests.length < 3 ? `Encore ${3 - interests.length} à choisir` : 'Découvrir Muzaya'}
          size="lg"
          full
          disabled={interests.length < 3 || loading}
          onPress={finish}
        />
      </View>
    </View>
  );
}
