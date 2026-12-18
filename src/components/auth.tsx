import { Text, View } from 'react-native';
import { fonts, radius, useTheme } from '@/theme';
import { Field, Tap, Txt } from './ui';

export function MethodSwitch({ value, onChange }: { value: 'email' | 'phone'; onChange: (v: 'email' | 'phone') => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.sunken, borderRadius: radius.pill, padding: 4 }}>
      {(['email', 'phone'] as const).map((m) => (
        <Tap
          key={m}
          onPress={() => onChange(m)}
          scale={1}
          style={{
            flex: 1,
            height: 38,
            borderRadius: radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: value === m ? colors.surface : 'transparent',
          }}
        >
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: value === m ? colors.ink : colors.muted }}>
            {m === 'email' ? 'E-mail' : 'Téléphone'}
          </Text>
        </Tap>
      ))}
    </View>
  );
}

export function PhoneField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { colors } = useTheme();
  return (
    <View>
      <Txt v="label" style={{ marginBottom: 8 }}>Numéro de téléphone</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View
          style={{
            height: 52,
            paddingHorizontal: 14,
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderColor: colors.line,
            backgroundColor: colors.surface,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <View style={{ width: 20, height: 14, borderRadius: 2, overflow: 'hidden', flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: '#009543' }} />
            <View style={{ flex: 1, backgroundColor: '#FBDE4A' }} />
            <View style={{ flex: 1, backgroundColor: '#DC241F' }} />
          </View>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15.5, color: colors.ink }}>+242</Text>
        </View>
        <Field style={{ flex: 1 }} placeholder="06 123 45 67" keyboardType="phone-pad" value={value} onChangeText={onChange} />
      </View>
    </View>
  );
}
