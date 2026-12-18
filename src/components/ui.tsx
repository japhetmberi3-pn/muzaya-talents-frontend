import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, makeStyles, monogramPalette, radius, space, useTheme } from '@/theme';
import { Image } from 'expo-image';
import type { UserSummary } from '@/data/types';

/* ───────────────────────── Typographie ───────────────────────── */

const useVariants = makeStyles((colors) => ({
  display: { fontFamily: fonts.display, fontSize: 38, lineHeight: 42, letterSpacing: -1, color: colors.ink },
  h1: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: colors.ink },
  h2: { fontFamily: fonts.displaySemi, fontSize: 21, lineHeight: 26, letterSpacing: -0.3, color: colors.ink },
  h3: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 21, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  meta: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.muted },
  label: { fontFamily: fonts.bodyHeavy, fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase', color: colors.muted },
  italic: { fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 22, color: colors.ink },
}));

export type TxtVariant = keyof ReturnType<typeof useVariants>;

export function Txt({ v = 'body', style, ...rest }: TextProps & { v?: TxtVariant; style?: StyleProp<TextStyle> }) {
  const variants = useVariants();
  return <Text {...rest} style={[variants[v], style]} />;
}

/* ───────────────────────── Pressable avec retour tactile ───────────────────────── */

export function Tap({ style, children, scale = 0.97, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scale?: number }) {
  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [style, pressed && { opacity: 0.85, transform: [{ scale }] }]}
    >
      {children as React.ReactNode}
    </Pressable>
  );
}

/* ───────────────────────── Boutons ───────────────────────── */

type BtnKind = 'ink' | 'accent' | 'outline' | 'ghost' | 'soft';

export function Button({
  label,
  onPress,
  kind = 'ink',
  icon,
  size = 'md',
  style,
  disabled,
  full,
}: {
  label: string;
  onPress?: () => void;
  kind?: BtnKind;
  icon?: keyof typeof Feather.glyphMap;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  full?: boolean;
}) {
  const { colors } = useTheme();
  const palette: Record<BtnKind, { bg: string; fg: string; border: string }> = {
    ink: { bg: colors.ink, fg: colors.paper, border: colors.ink },
    accent: { bg: colors.laterite, fg: colors.onAccent, border: colors.laterite },
    outline: { bg: 'transparent', fg: colors.ink, border: colors.lineStrong },
    ghost: { bg: 'transparent', fg: colors.ink, border: 'transparent' },
    soft: { bg: colors.sunken, fg: colors.ink, border: colors.sunken },
  };
  const p = palette[kind];
  const h = size === 'sm' ? 36 : size === 'lg' ? 54 : 46;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={[
        {
          height: h,
          paddingHorizontal: size === 'sm' ? 14 : 20,
          borderRadius: radius.pill,
          backgroundColor: p.bg,
          borderWidth: 1.5,
          borderColor: p.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.4 : 1,
          alignSelf: full ? 'stretch' : 'auto',
        },
        style,
      ]}
    >
      {icon && <Feather name={icon} size={size === 'sm' ? 15 : 17} color={p.fg} />}
      <Text style={{ color: p.fg, fontFamily: fonts.bodyBold, fontSize: size === 'sm' ? 13.5 : 15 }}>{label}</Text>
    </Tap>
  );
}

export function IconButton({
  name,
  onPress,
  size = 22,
  color,
  badge,
  bg,
  style,
}: {
  name: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  size?: number;
  color?: string;
  badge?: boolean;
  bg?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Tap
      onPress={onPress}
      hitSlop={8}
      scale={0.9}
      style={[{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }, style]}
    >
      <Feather name={name} size={size} color={color ?? colors.ink} />
      {badge && (
        <View style={{ position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.laterite, borderWidth: 2, borderColor: colors.paper }} />
      )}
    </Tap>
  );
}

/* ───────────────────────── Chips ───────────────────────── */

export function Chip({
  label,
  active,
  onPress,
  icon,
  tone = 'ink',
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Feather.glyphMap;
  tone?: 'ink' | 'accent';
}) {
  const { colors } = useTheme();
  const activeBg = tone === 'accent' ? colors.laterite : colors.ink;
  const activeFg = tone === 'accent' ? colors.onAccent : colors.paper;
  return (
    <Tap
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        height: 34,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: active ? activeBg : colors.line,
        backgroundColor: active ? activeBg : colors.surface,
      }}
    >
      {icon && <Feather name={icon} size={14} color={active ? activeFg : colors.inkSoft} />}
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13.5, color: active ? activeFg : colors.inkSoft }}>{label}</Text>
    </Tap>
  );
}

export function Tag({ label, color }: { label: string; color?: string }) {
  const { colors } = useTheme();
  return <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13.5, color: color ?? colors.muted }}>#{label}</Text>;
}

/* ───────────────────────── Avatar monogramme ───────────────────────── */

const hash = (s: string) => s.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function Avatar({ user, size = 40, ring, onPress }: { user: Pick<UserSummary, 'name' | 'id' | 'type'> & { avatar?: string | null }; size?: number; ring?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const pal = monogramPalette[hash(user.id + user.name) % monogramPalette.length];
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const isCompany = user.type === 'company';
  const r = isCompany ? size * 0.28 : size / 2;
  const inner = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: r,
        backgroundColor: pal.bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 3 : 0,
        borderColor: colors.paper,
      }}
    >
      <Text style={{ color: pal.fg, fontFamily: isCompany ? fonts.bodyHeavy : fonts.displaySemi, fontSize: size * (isCompany ? 0.34 : 0.4), letterSpacing: isCompany ? 0.5 : -0.5 }}>
        {initials}
      </Text>
      {user.avatar ? (
        <Image source={user.avatar} style={{ position: 'absolute', top: 0, left: 0, width: size, height: size, borderRadius: r }} contentFit="cover" transition={150} />
      ) : null}
    </View>
  );
  return onPress ? <Tap onPress={onPress} scale={0.94}>{inner}</Tap> : inner;
}

export function AvatarStack({ users, size = 26 }: { users: (Pick<UserSummary, 'name' | 'id' | 'type'> & { avatar?: string | null })[]; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row' }}>
      {users.map((u, i) => (
        <View key={u.id} style={{ marginLeft: i === 0 ? 0 : -size * 0.32, borderRadius: size, borderWidth: 2, borderColor: colors.surface }}>
          <Avatar user={u} size={size} />
        </View>
      ))}
    </View>
  );
}

export function Verified({ size = 14 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name="check" size={size * 0.68} color={colors.paper} />
    </View>
  );
}

export function NameLine({ user, size = 15 }: { user: Pick<UserSummary, 'name' | 'verified'>; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}>
      <Text numberOfLines={1} style={{ fontFamily: fonts.bodyBold, fontSize: size, color: colors.ink, flexShrink: 1 }}>
        {user.name}
      </Text>
      {user.verified && <Verified size={size - 2} />}
    </View>
  );
}

/* ───────────────────────── Divers ───────────────────────── */

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong }, style]} />;
}

export function SectionHead({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: space.xl, marginBottom: space.md }, style]}>
      <Txt v="h2">{title}</Txt>
      {action && (
        <Tap onPress={onAction} hitSlop={8}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.laterite }}>{action}</Text>
        </Tap>
      )}
    </View>
  );
}

export const compact = (n: number) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} M`;
  if (n >= 10_000) return `${Math.round(n / 1000)} k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace('.', ',').replace(',0', '')} k`;
  return String(n);
};

/* ───────────────────────── Champ de saisie ───────────────────────── */

export function Field({ label, hint, style, ...rest }: TextInputProps & { label?: string; hint?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      {label && <Txt v="label" style={{ marginBottom: 8 }}>{label}</Txt>}
      <TextInput
        placeholderTextColor={colors.faint}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={{
          minHeight: rest.multiline ? 110 : 52,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: focused ? colors.ink : colors.line,
          backgroundColor: colors.surface,
          paddingHorizontal: 16,
          paddingTop: rest.multiline ? 14 : 0,
          fontFamily: fonts.body,
          fontSize: 15.5,
          color: colors.ink,
          textAlignVertical: rest.multiline ? 'top' : 'center',
        }}
      />
      {hint && <Txt v="meta" style={{ marginTop: 6 }}>{hint}</Txt>}
    </View>
  );
}

/* ───────────────────────── Onglets soulignés (indicateur animé) ───────────────────────── */

export function Underline({ items, value, onChange, style }: { items: string[]; value: number; onChange: (i: number) => void; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const [layouts, setLayouts] = useState<{ x: number; w: number }[]>([]);
  const x = useRef(new Animated.Value(0)).current;
  const w = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const l = layouts[value];
    if (!l) return;
    Animated.parallel([
      Animated.spring(x, { toValue: l.x, useNativeDriver: false, speed: 22, bounciness: 4 }),
      Animated.spring(w, { toValue: l.w, useNativeDriver: false, speed: 22, bounciness: 4 }),
    ]).start();
  }, [value, layouts, x, w]);

  const onLayout = (i: number) => (e: LayoutChangeEvent) => {
    const { x: lx, width } = e.nativeEvent.layout;
    setLayouts((prev) => {
      const next = [...prev];
      next[i] = { x: lx, w: width };
      return next;
    });
  };

  return (
    <View style={[{ flexDirection: 'row', gap: 22, paddingHorizontal: space.xl }, style]}>
      {items.map((it, i) => (
        <Pressable key={it} onPress={() => onChange(i)} onLayout={onLayout(i)} hitSlop={6} style={{ paddingVertical: 10 }}>
          <Text style={{ fontFamily: i === value ? fonts.bodyHeavy : fonts.bodySemi, fontSize: 15, color: i === value ? colors.ink : colors.muted }}>{it}</Text>
        </Pressable>
      ))}
      <Animated.View style={{ position: 'absolute', bottom: 0, height: 3, borderRadius: 2, backgroundColor: colors.laterite, left: x, width: w }} />
    </View>
  );
}

/* ───────────────────────── En-tête d'écran secondaire ───────────────────────── */

export function TopBar({ title, right, transparent }: { title?: string; right?: React.ReactNode; transparent?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top + 4,
        paddingHorizontal: space.md,
        paddingBottom: 6,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: transparent ? 'transparent' : colors.paper,
      }}
    >
      <IconButton name="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink }}>
        {title}
      </Text>
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

/* ───────────────────────── Interrupteur ───────────────────────── */

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  const a = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: value ? 1 : 0, useNativeDriver: false, speed: 20, bounciness: 6 }).start();
  }, [value, a]);
  return (
    <Pressable onPress={() => onChange(!value)} hitSlop={8}>
      <Animated.View
        style={{
          width: 48,
          height: 28,
          borderRadius: 14,
          padding: 3,
          backgroundColor: a.interpolate({ inputRange: [0, 1], outputRange: [colors.lineStrong, colors.forest] }),
        }}
      >
        <Animated.View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: colors.surface,
            transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }],
          }}
        />
      </Animated.View>
    </Pressable>
  );
}
