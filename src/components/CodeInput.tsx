import { useEffect, useRef, useState } from 'react';
import { Text, TextInput, type TextInputInstance, View } from 'react-native';
import { fonts, radius, useTheme } from '@/theme';
import { Tap, Txt } from './ui';

/** Saisie d'un code à 6 chiffres (cases), avec renvoi temporisé. */
export function CodeInput({ value, onChange, onResend }: { value: string; onChange: (v: string) => void; onResend?: () => Promise<unknown> }) {
  const { colors } = useTheme();
  const ref = useRef<TextInputInstance>(null);
  const [wait, setWait] = useState(45);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  return (
    <View style={{ gap: 14 }}>
      <Tap onPress={() => ref.current?.focus()} scale={1} style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        {Array.from({ length: 6 }).map((_, i) => {
          const filled = value[i];
          const current = i === value.length;
          return (
            <View
              key={i}
              style={{
                flex: 1,
                aspectRatio: 0.82,
                borderRadius: radius.md,
                borderWidth: 1.5,
                borderColor: current ? colors.ink : colors.line,
                backgroundColor: filled ? colors.surface : colors.sunken,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: fonts.display, fontSize: 26, color: colors.ink }}>{filled ?? ''}</Text>
            </View>
          );
        })}
      </Tap>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoFocus
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
      />
      {onResend && (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Txt v="small">Rien reçu ?</Txt>
          {wait > 0 ? (
            <Text style={{ fontFamily: fonts.bodyBold, color: colors.muted, fontSize: 13 }}>
              Renvoyer dans 0:{String(wait).padStart(2, '0')}
            </Text>
          ) : (
            <Tap onPress={() => onResend().finally(() => setWait(45))}>
              <Text style={{ fontFamily: fonts.bodyBold, color: colors.laterite, fontSize: 13 }}>Renvoyer le code</Text>
            </Tap>
          )}
        </View>
      )}
    </View>
  );
}
