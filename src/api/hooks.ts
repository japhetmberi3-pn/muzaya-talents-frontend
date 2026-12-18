import { useQuery } from '@tanstack/react-query';
import { categories as localCategories } from '@/data/categories';
import { useApp } from '@/store/app-store';
import { discoverApi, notificationsApi } from './index';

/** Domaines : liste locale tout de suite, remplacée par celle de l'API (avec le nombre de talents). */
export function useCategories() {
  const { data } = useQuery({ queryKey: ['categories'], queryFn: discoverApi.categories, staleTime: 10 * 60_000 });
  return data && data.length ? data : localCategories;
}

/** Notifications non lues (rafraîchi toutes les minutes). */
export function useUnreadNotifications() {
  const { authed } = useApp();
  const { data } = useQuery({ queryKey: ['notifications', 'unread'], queryFn: notificationsApi.unreadCount, enabled: authed, refetchInterval: 60_000 });
  return data?.unread ?? 0;
}
