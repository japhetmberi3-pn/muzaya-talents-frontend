import type {
  AppNotification,
  Category,
  CategoryId,
  Comment,
  Conversation,
  Me,
  Message,
  Post,
  PostKind,
  Settings,
  User,
  UserSummary,
} from '@/data/types';
import { api } from './client';

export { API_URL, ApiError, appendFile, errorMessage, setUnauthorizedHandler, tokenStore } from './client';

/* ───────── Formes de pagination renvoyées par Laravel ───────── */

export type CursorPage<T> = { data: T[]; meta: { next_cursor: string | null; prev_cursor: string | null; per_page: number } };
export type NumberPage<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number } };
export type FeedPage<T> = { data: T[]; meta: { page: number; hasMore: boolean; nextPage: number | null } };

type AuthResponse = { token: string; user: Me; verificationSentTo?: string | null };

/* ───────── Authentification ───────── */

export const authApi = {
  login: (login: string, password: string) => api<AuthResponse>('auth/login', { body: { login, password, deviceName: 'app' } }),
  register: (body: { type: 'individual' | 'company'; name: string; username: string; email?: string; phone?: string; password: string }) =>
    api<AuthResponse>('auth/register', { body: { ...body, deviceName: 'app' } }),
  verify: (code: string, channel?: 'email' | 'phone') => api<{ user: Me }>('auth/verify', { body: { code, channel } }),
  resendCode: (channel?: 'email' | 'phone') => api<{ sentTo: string | null }>('auth/resend-code', { body: { channel } }),
  forgotPassword: (login: string) => api<{ message: string }>('auth/forgot-password', { body: { login } }),
  resetPassword: (login: string, code: string, password: string) => api<{ message: string }>('auth/reset-password', { body: { login, code, password } }),
  logout: () => api('auth/logout', { method: 'POST' }),
  logoutAll: () => api('auth/logout-all', { method: 'POST' }),
  deleteAccount: (password: string) => api('auth/account', { method: 'DELETE', body: { password } }),
};

/* ───────── Mon compte ───────── */

export const meApi = {
  get: () => api<Me>('me'),
  update: (body: Partial<{ name: string; username: string; headline: string; bio: string; city: string; country: string; category: CategoryId | null; openToCollab: boolean; contactEmail: string | null; contactPhone: string | null }>) =>
    api<Me>('me', { method: 'PATCH', body }),
  interests: (categories: CategoryId[]) => api<Me>('me/interests', { method: 'PUT', body: { categories } }),
  settings: (s: Partial<Settings>) => api<Me>('me/settings', { method: 'PATCH', body: s }),
  skills: (skills: string[]) => api<Me>('me/skills', { method: 'PUT', body: { skills } }),
  upload: (kind: 'avatar' | 'cover', form: FormData) => api<Me>(`me/${kind}`, { method: 'POST', form }),
  addItem: (type: 'experiences' | 'education' | 'links', body: Record<string, unknown>) => api<Me>(`me/${type}`, { body }),
  updateItem: (type: 'experiences' | 'education' | 'links', id: string, body: Record<string, unknown>) => api<Me>(`me/${type}/${id}`, { method: 'PATCH', body }),
  removeItem: (type: 'experiences' | 'education' | 'links', id: string) => api<Me>(`me/${type}/${id}`, { method: 'DELETE' }),
  saved: () => api<NumberPage<Post>>('me/saved'),
  blocked: () => api<UserSummary[]>('me/blocked'),
};

/* ───────── Profils ───────── */

export const usersApi = {
  show: (username: string) => api<User>(`users/${encodeURIComponent(username)}`),
  posts: (username: string, cursor?: string | null, kind?: PostKind) => api<CursorPage<Post>>(`users/${encodeURIComponent(username)}/posts`, { query: { cursor, kind } }),
  projects: (username: string) => api<CursorPage<Post>>(`users/${encodeURIComponent(username)}/projects`),
  following: (username: string) => api<NumberPage<UserSummary>>(`users/${encodeURIComponent(username)}/following`),
  suggestions: (limit = 10) => api<UserSummary[]>('users/suggestions', { query: { limit } }),
  follow: (id: string) => api<{ following: boolean; followers: number }>(`users/${id}/follow`, { method: 'POST' }),
  unfollow: (id: string) => api<{ following: boolean; followers: number }>(`users/${id}/follow`, { method: 'DELETE' }),
  block: (id: string) => api(`users/${id}/block`, { method: 'POST' }),
  unblock: (id: string) => api(`users/${id}/block`, { method: 'DELETE' }),
};

/* ───────── Fils et publications ───────── */

export type FeedTab = 'for-you' | 'following' | 'category';

export const feedApi = {
  forYou: (page: number, exclude?: PostKind[]) => api<FeedPage<Post>>('feed', { query: { tab: 'for-you', page, exclude } }),
  following: (cursor?: string | null) => api<CursorPage<Post>>('feed', { query: { tab: 'following', cursor } }),
  category: (category: CategoryId, cursor?: string | null) => api<CursorPage<Post>>('feed', { query: { tab: 'category', category, cursor } }),
  videos: (page: number) => api<FeedPage<Post>>('feed/videos', { query: { page } }),
  trending: (limit = 10) => api<Post[]>('feed/trending', { query: { limit } }),
};

export const postsApi = {
  create: (form: FormData) => api<Post>('posts', { method: 'POST', form }),
  get: (id: string) => api<Post>(`posts/${id}`),
  update: (id: string, body: Partial<Post>) => api<Post>(`posts/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => api(`posts/${id}`, { method: 'DELETE' }),
  like: (id: string) => api<{ liked: boolean; likes: number }>(`posts/${id}/like`, { method: 'POST' }),
  unlike: (id: string) => api<{ liked: boolean; likes: number }>(`posts/${id}/like`, { method: 'DELETE' }),
  save: (id: string) => api(`posts/${id}/save`, { method: 'POST' }),
  unsave: (id: string) => api(`posts/${id}/save`, { method: 'DELETE' }),
  share: (id: string) => api(`posts/${id}/share`, { method: 'POST' }),
  view: (id: string, seconds = 0) => api(`posts/${id}/view`, { body: { seconds } }),
  comments: (id: string, cursor?: string | null) => api<CursorPage<Comment>>(`posts/${id}/comments`, { query: { cursor } }),
  addComment: (id: string, text: string, parentId?: string) => api<Comment>(`posts/${id}/comments`, { body: { text, parentId } }),
  removeComment: (id: string) => api(`comments/${id}`, { method: 'DELETE' }),
  likeComment: (id: string) => api<{ liked: boolean; likes: number }>(`comments/${id}/like`, { method: 'POST' }),
  unlikeComment: (id: string) => api<{ liked: boolean; likes: number }>(`comments/${id}/like`, { method: 'DELETE' }),
  propose: (id: string, text?: string) => api<Conversation>(`posts/${id}/propose`, { body: { text } }),
};

/* ───────── Découverte ───────── */

export type SearchType = 'all' | 'talents' | 'companies' | 'posts' | 'projects' | 'articles' | 'collabs' | 'hashtags' | 'skills';
export type SearchAll = {
  talents: UserSummary[];
  companies: UserSummary[];
  projects: Post[];
  posts: Post[];
  articles: Post[];
  collabs: Post[];
  hashtags: { tag: string; posts: number }[];
  skills: { name: string; talents: number }[];
};

export const discoverApi = {
  categories: () => api<Category[]>('categories'),
  searchAll: (q: { q?: string; category?: CategoryId | null; city?: string | null }) => api<SearchAll>('search', { query: { ...q, type: 'all' } }),
  trendingTags: () => api<{ data: { tag: string; posts: number }[] }>('hashtags/trending'),
};

/* ───────── Messagerie ───────── */

export const chatApi = {
  list: () => api<NumberPage<Conversation> & { meta: { unreadConversations: number } }>('conversations'),
  open: (userId: string, text?: string, context?: string) => api<Conversation>('conversations', { body: { userId, text, context } }),
  messages: (id: string, cursor?: string | null) => api<CursorPage<Message> & { conversation: Conversation }>(`conversations/${id}`, { query: { cursor } }),
  send: (id: string, text: string) => api<Message>(`conversations/${id}/messages`, { body: { text } }),
  sendImage: (id: string, form: FormData) => api<Message>(`conversations/${id}/messages`, { method: 'POST', form }),
  read: (id: string) => api(`conversations/${id}/read`, { method: 'POST' }),
};

/* ───────── Notifications et signalements ───────── */

export const notificationsApi = {
  list: (filter: 'all' | 'mentions' | 'collabs' = 'all') => api<NumberPage<AppNotification> & { meta: { unread: number } }>('notifications', { query: { filter } }),
  unreadCount: () => api<{ unread: number }>('notifications/unread-count'),
  readAll: () => api('notifications/read-all', { method: 'POST' }),
  read: (id: string) => api(`notifications/${id}/read`, { method: 'POST' }),
};

export type ReportReason = 'scam' | 'harassment' | 'nudity' | 'violence' | 'plagiarism' | 'spam' | 'other';

export const reportsApi = {
  create: (type: 'post' | 'comment' | 'user' | 'message', id: string, reason: ReportReason, details?: string) =>
    api<{ id: string; message: string }>('reports', { body: { type, id: Number(id), reason, details } }),
};
