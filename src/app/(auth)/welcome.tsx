import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Wordmark } from '@/components/Wordmark';
import { Button, Txt } from '@/components/ui';
import { img } from '@/data/images';
import { fonts, makeStyles, radius, space } from '@/theme';

const { width, height } = Dimensions.get('window');
const COLLAGE_H = Math.min(400, height * 0.42);

const tiles = [
  { seed: 'w-music', label: 'Chanteuse', place: 'Pointe-Noire', rotate: '-6deg', left: 0.04, top: 0.06, w: 0.36 },
  { seed: 'w-paint', label: 'Peintre', place: 'Brazzaville', rotate: '4deg', left: 0.37, top: 0, w: 0.33 },
  { seed: 'w-dance', label: 'Danseur', place: 'Dolisie', rotate: '-3deg', left: 0.64, top: 0.3, w: 0.33 },
  { seed: 'w-photo', label: 'Photographe', place: 'Brazzaville', rotate: '5deg', left: 0.22, top: 0.44, w: 0.31 },
];

export default function Welcome() {
  const s = useS();
  const insets = useSafeAreaInsets();
  const anims = useRef(tiles.map(() => new Animated.Value(0))).current;
  const textIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.stagger(
        110,
        anims.map((a) => Animated.spring(a, { toValue: 1, useNativeDriver: true, speed: 9, bounciness: 7 })),
      ),
    ]).start();
    Animated.timing(textIn, { toValue: 1, duration: 600, delay: 380, useNativeDriver: true }).start();
  }, [anims, textIn]);

  return (
    <View style={[s.root, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16 }]}>
      <View style={{ paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Wordmark />
        <Txt v="label">Congo · bêta</Txt>
      </View>

      {/* Collage */}
      <View style={s.collage}>
        {tiles.map((t, i) => {
          const w = width * t.w;
          const left = width * t.left;
          return (
            <Animated.View
              key={t.seed}
              style={[
                s.tile,
                {
                  width: w,
                  left,
                  top: COLLAGE_H * t.top,
                  opacity: anims[i],
                  transform: [
                    { rotate: t.rotate },
                    { translateY: anims[i].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
                    { scale: anims[i].interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
                  ],
                },
              ]}
            >
              <Image source={img(t.seed, 500, 620)} style={{ width: '100%', aspectRatio: 0.82, borderRadius: 4 }} contentFit="cover" />
              <View style={{ paddingTop: 8, paddingHorizontal: 2 }}>
                <Text style={s.tileLabel}>{t.label}</Text>
                <Text style={s.tilePlace}>{t.place}</Text>
              </View>
            </Animated.View>
          );
        })}
      </View>

      <Animated.View
        style={{
          paddingHorizontal: space.xl,
          opacity: textIn,
          transform: [{ translateY: textIn.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        }}
      >
        <Text style={s.headline}>
          Ton art{'\n'}
          <Text style={s.headlineItalic}>parle</Text> pour toi.
        </Text>
        <Txt v="body" style={{ marginTop: 12, fontSize: 16, lineHeight: 23 }}>
          Présente tes projets, rencontre d’autres artistes et crée avec eux. Le réseau des artistes du Congo.
        </Txt>

        <View style={{ gap: 10, marginTop: 26 }}>
          <Button label="Créer mon compte" size="lg" full onPress={() => router.push('/(auth)/register')} />
          <Button label="J’ai déjà un compte" kind="outline" size="lg" full onPress={() => router.push('/(auth)/login')} />
        </View>
        <Txt v="meta" style={{ textAlign: 'center', marginTop: 14 }}>
          En continuant, tu acceptes les conditions d’utilisation.
        </Txt>
      </Animated.View>
    </View>
  );
}

const useS = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.paper, justifyContent: 'space-between' },
  collage: { height: COLLAGE_H, marginTop: 18 },
  tile: {
    position: 'absolute',
    backgroundColor: colors.surface,
    padding: 8,
    paddingBottom: 10,
    borderRadius: radius.sm,
    shadowColor: '#3A2A14',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  tileLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  tilePlace: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted },
  headline: { fontFamily: fonts.display, fontSize: 44, lineHeight: 46, letterSpacing: -1.4, color: colors.ink },
  headlineItalic: { fontFamily: fonts.displayBlackItalic, color: colors.laterite },
}));
