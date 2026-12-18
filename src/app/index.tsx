import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Wordmark } from '@/components/Wordmark';
import { useApp } from '@/store/app-store';
import { useTheme } from '@/theme';

export default function Index() {
  const { status } = useApp();
  const { colors } = useTheme();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: colors.paper }}>
        <Wordmark size={30} />
        <ActivityIndicator color={colors.laterite} />
      </View>
    );
  }
  return <Redirect href={status === 'authed' ? '/(tabs)' : '/(auth)/welcome'} />;
}
