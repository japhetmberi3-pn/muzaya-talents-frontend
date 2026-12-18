import { useLocalSearchParams } from 'expo-router';
import { ProfileView } from '@/components/ProfileView';
import { useApp } from '@/store/app-store';

export default function UserProfile() {
  const { username = '' } = useLocalSearchParams<{ username: string }>();
  const { me } = useApp();
  return <ProfileView username={username} isMe={me?.username === username} />;
}
