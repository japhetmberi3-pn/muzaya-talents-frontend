import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/store/app-store';
import { fonts, useTheme } from '@/theme';

type Option = { key: string; label: string; icon: keyof typeof Feather.glyphMap; href: string; accent?: boolean };

const BASE: Option[] = [
  { key: 'project', label: 'Projet', icon: 'award', href: '/compose/project', accent: true },
  { key: 'video', label: 'Vidéo', icon: 'video', href: '/compose/video' },
  { key: 'images', label: 'Photos', icon: 'image', href: '/compose/images' },
  { key: 'article', label: 'Article', icon: 'file-text', href: '/compose/article' },
  { key: 'collab', label: 'Collab', icon: 'users', href: '/compose/collab' },
  { key: 'contact', label: 'Contacter', icon: 'send', href: '/new-message', accent: true },
];

const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/**
 * Menu du bouton central, en cadran : les options se déploient en arc au-dessus du bouton,
 * comme les graduations d'un compteur ; l'aiguille balaie le cadran puis pointe l'option touchée.
 */
export function FanMenu({ open, onClose, bottom }: { open: boolean; onClose: () => void; bottom: number }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { drafts } = useApp();
  const options = drafts.length ? [...BASE, { key: 'drafts', label: `Brouillons (${drafts.length})`, icon: 'archive', href: '/(tabs)/create' } as Option] : BASE;

  const R = Math.min(width / 2 - 40, 140);
  const backdrop = useRef(new Animated.Value(0)).current;
  const needle = useRef(new Animated.Value(-90)).current;
  const items = useRef(BASE.concat({ key: 'x' } as Option).map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (!open) return;
    backdrop.setValue(0);
    needle.setValue(-90);
    items.forEach((v) => v.setValue(0));
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 1, duration: 180, useNativeDriver: true }),
      // Balayage de l'aiguille, de gauche à droite, puis retour au centre.
      Animated.sequence([
        Animated.timing(needle, { toValue: 90, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(needle, { toValue: 0, useNativeDriver: true, speed: 10, bounciness: 8 }),
      ]),
      Animated.stagger(
        45,
        items.slice(0, options.length).map((v) => Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 9 })),
      ),
    ]).start();
  }, [open, backdrop, needle, items, options.length]);

  const close = (then?: () => void) => {
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 0, duration: 160, useNativeDriver: true }),
      ...items.map((v) => Animated.timing(v, { toValue: 0, duration: 140, useNativeDriver: true })),
    ]).start(() => {
      onClose();
      then?.();
    });
  };

  // Angle de chaque option sur le cadran : de 165° (gauche) à 15° (droite), au-dessus du bouton.
  const angleOf = (i: number) => 165 - (i * 150) / (options.length - 1);

  const choose = (o: Option, i: number) => {
    tap();
    Animated.spring(needle, { toValue: 90 - angleOf(i), useNativeDriver: true, speed: 30, bounciness: 4 }).start();
    setTimeout(() => close(() => router.push(o.href as never)), 160);
  };

  const ticks = Array.from({ length: 19 }, (_, k) => k * 10); // graduations tous les 10°

  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={() => close()} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,16,13,0.78)', opacity: backdrop }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} />
      </Animated.View>

      {/* Ancre : centre du bouton « + » */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: width / 2, bottom: bottom + 18 }}>
        {/* Cadran */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -R - 34, bottom: 0, width: 2 * R + 68, height: R + 34, opacity: backdrop, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, width: 2 * R + 68, height: 2 * R + 68, borderRadius: R + 34, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)' }} />
          <View style={{ position: 'absolute', left: 34 + R * 0.38, top: R * 0.38 + 34, width: 2 * R * 0.62, height: 2 * R * 0.62, borderRadius: R * 0.62, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }} />
          {ticks.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const r = R + 24;
            const major = deg % 30 === 0;
            return (
              <View
                key={deg}
                style={{
                  position: 'absolute',
                  left: R + 34 + r * Math.cos(rad) - 1,
                  top: R + 34 - r * Math.sin(rad) - (major ? 7 : 4),
                  width: 2,
                  height: major ? 14 : 8,
                  backgroundColor: major ? colors.ochre : 'rgba(255,255,255,0.35)',
                  transform: [{ rotate: `${90 - deg}deg` }],
                }}
              />
            );
          })}
        </Animated.View>

        {/* Aiguille */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: -2,
            bottom: -R * 0.55,
            width: 4,
            height: R * 1.1,
            opacity: backdrop,
            transform: [{ rotate: needle.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) }],
          }}
        >
          <View style={{ height: R * 0.55, width: 4, borderRadius: 2, backgroundColor: colors.ochre }} />
        </Animated.View>

        {/* Options */}
        {options.map((o, i) => {
          const rad = (angleOf(i) * Math.PI) / 180;
          const x = R * Math.cos(rad);
          const y = -R * Math.sin(rad);
          const v = items[i];
          return (
            <Animated.View
              key={o.key}
              style={{
                position: 'absolute',
                left: -32,
                top: -32,
                width: 64,
                alignItems: 'center',
                opacity: v,
                transform: [
                  { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
                  { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, y] }) },
                  { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
                ],
              }}
            >
              <Pressable
                onPress={() => choose(o, i)}
                onPressIn={() => Animated.spring(needle, { toValue: 90 - angleOf(i), useNativeDriver: true, speed: 30, bounciness: 4 }).start()}
                style={({ pressed }) => [
                  s.option,
                  { backgroundColor: o.accent ? colors.ochre : '#1F6B52', transform: [{ scale: pressed ? 0.92 : 1 }] },
                ]}
              >
                <Feather name={o.icon} size={22} color={o.accent ? '#14231E' : '#fff'} />
              </Pressable>
              <Text style={s.optionLabel} numberOfLines={1}>
                {o.label}
              </Text>
            </Animated.View>
          );
        })}

        {/* Bouton central (devient ×) */}
        <Pressable onPress={() => close()} style={{ position: 'absolute', left: -25, top: -2 }}>
          <Animated.View
            style={[
              s.center,
              { backgroundColor: colors.ochre, transform: [{ rotate: backdrop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] },
            ]}
          >
            <Feather name="plus" size={24} color="#14231E" />
          </Animated.View>
        </Pressable>
      </View>

      <Animated.Text style={[s.hint, { bottom: bottom + R + 96, opacity: backdrop }]}>Que veux-tu faire ?</Animated.Text>
    </Modal>
  );
}

const s = StyleSheet.create({
  option: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  optionLabel: { marginTop: 6, color: '#fff', fontFamily: fonts.bodyBold, fontSize: 12 },
  center: { width: 50, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: '#fff', fontFamily: fonts.display, fontSize: 24 },
});
