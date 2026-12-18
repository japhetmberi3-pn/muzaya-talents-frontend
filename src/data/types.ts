import type { Palette } from '@/theme';

type PaletteKey = keyof Palette;
export type CategoryId =
  | 'musique'
  | 'arts'
  | 'photographie'
  | 'audiovisuel'
  | 'danse'
  | 'scene'
  | 'mode'
  | 'ecriture'
  | 'artisanat'
  | 'design';

export type Category = {
  id: CategoryId;
  label: string;
  short: string;
  icon: string; // Feather icon name
  /** Nom de jeton du thème (ex. 'river') : lire avec colors[tint]. */
  tint: PaletteKey;
  /** Nom de jeton du thème (ex. 'riverSoft'). */
  soft: PaletteKey;
  talents: number;
};

export type AccountType = 'individual' | 'company';

export type Experience = { id?: string; role: string; org: string; period: string; place?: string | null; startYear?: number; endYear?: number | null };
export type Education = { id?: string; degree: string; school: string; period: string; startYear?: number; endYear?: number | null };

/** Forme courte d'un compte (auteur, résultat de recherche…). */
export type UserSummary = {
  id: string;
  name: string;
  username: string;
  headline: string;
  type: AccountType;
  category: CategoryId | null;
  city: string;
  country: string;
  verified?: boolean;
  avatar?: string | null;
  cover?: string | null;
  openToCollab?: boolean;
  followers?: number;
  isFollowing?: boolean;
};

/** Profil complet. */
export type User = UserSummary & {
  bio: string;
  followers: number;
  following: number;
  postsCount?: number;
  skills: string[];
  experiences: Experience[];
  education: Education[];
  links: { id?: string; label: string; url: string }[];
  contact?: { email: string | null; phone: string | null };
  isMe?: boolean;
  followsYou?: boolean;
  isBlocked?: boolean;
};

export type Settings = {
  dataSaver: boolean;
  autoplay: boolean;
  videoQuality: 'auto' | 'low' | 'high';
  notif: Record<'follow' | 'like' | 'comment' | 'message' | 'collab' | 'mention', boolean>;
  showContact: boolean;
};

/** Compte connecté. */
export type Me = User & {
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  contactEmail?: string | null;
  contactPhone?: string | null;
  role: 'user' | 'moderator' | 'admin';
  interests: CategoryId[];
  settings: Settings;
};

export type PostKind = 'video' | 'images' | 'article' | 'project' | 'collab';

export type MediaItem = {
  id: string;
  type: 'image' | 'video';
  url: string | null;
  thumbnail: string | null;
  width?: number | null;
  height?: number | null;
  duration?: string | null;
  status: 'pending' | 'ready' | 'failed';
};

export type Post = {
  id: string;
  authorId: string;
  author?: UserSummary;
  kind: PostKind;
  category: CategoryId;
  time: string;
  text: string;
  hashtags: string[];
  likes: number;
  comments: number;
  shares: number;
  views?: number;
  media?: string[];
  duration?: string;
  title?: string;
  readTime?: string;
  body?: string[];
  skills?: string[];
  collaborators?: string[];
  lookingFor?: string | null;
  location?: string | null;
  deadline?: string | null;
  isRemote?: boolean;
  mediaItems?: MediaItem[];
  videoUrl?: string | null;
  collaboratorUsers?: UserSummary[];
  saves?: number;
  liked?: boolean;
  saved?: boolean;
  isMine?: boolean;
  status?: 'processing' | 'published' | 'removed';
  createdAt?: string;
};

export type Comment = {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  time: string;
  likes: number;
  parentId?: string | null;
  author?: UserSummary;
  liked?: boolean;
  isMine?: boolean;
  replies?: Comment[];
};

export type Message = {
  id: string;
  conversationId?: string;
  senderId?: string;
  createdAt?: string;
  fromMe: boolean;
  text?: string | null;
  image?: string | null;
  time: string;
};

export type Conversation = {
  id: string;
  withId: string | null;
  with?: UserSummary | null;
  unread: number;
  lastTime: string;
  context?: string | null;
  postId?: string | null;
  lastMessage?: Message | null;
  messages?: Message[];
};

export type NotificationKind =
  | 'follow'
  | 'like'
  | 'comment'
  | 'reply'
  | 'mention'
  | 'collab'
  | 'message'
  | 'admin';

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  actorIds: string[];
  text: string;
  time: string;
  group: 'today' | 'week' | 'earlier';
  postId?: string | null;
  conversationId?: string | null;
  actors?: Pick<UserSummary, 'id' | 'name' | 'username' | 'type' | 'avatar'>[];
  read?: boolean;
};
