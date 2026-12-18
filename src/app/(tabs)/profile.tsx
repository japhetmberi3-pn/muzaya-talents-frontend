import { ProfileView } from '@/components/ProfileView';
import { useMe } from '@/store/app-store';

export default function MyProfile() {
  return <ProfileView username={useMe().username} isMe />;
}
