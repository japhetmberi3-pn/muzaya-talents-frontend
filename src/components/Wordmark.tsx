import { Text, View } from 'react-native';
import { fonts, useTheme } from '@/theme';

/** Logotype provisoire : « muzaya » en italique, ponctué d'un carré latérite. */
export function Wordmark({ size = 24, light }: { size?: number; light?: boolean }) {
  const { colors } = useTheme();
  const fg = light ? colors.onMedia : colors.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      <Text style={{ fontFamily: fonts.displayBlackItalic, fontSize: size, lineHeight: size * 1.1, letterSpacing: -0.8, color: fg }}>muzaya</Text>
      <View style={{ width: size * 0.22, height: size * 0.22, backgroundColor: colors.laterite, marginLeft: 2, marginBottom: size * 0.2 }} />
      <Text
        style={{
          fontFamily: fonts.bodyHeavy,
          fontSize: size * 0.4,
          letterSpacing: 1.6,
          color: light ? colors.onMedia : colors.muted,
          marginLeft: 6,
          marginBottom: size * 0.16,
          textTransform: 'uppercase',
        }}
      >
        talents
      </Text>
    </View>
  );
}
