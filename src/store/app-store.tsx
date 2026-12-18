import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { authApi, errorMessage, meApi, postsApi, setUnauthorizedHandler, tokenStore, usersApi } from '@/api';
import type { CategoryId, Me, Post, PostKind, Settings, UserSummary } from '@/data/types';

export type { Settings };
export type Draft = { id: string; kind: PostKind; title: string; savedAt: string };

const DEFAULT_SETTINGS: Settings = {
  dataSaver: true,
  autoplay: false,
  videoQuality: 'auto',
  notif: { follow: true, like: true, comment: true, message: true, collab: true, mention: true },
  showContact: false,
};

type Status = 'loading' | 'guest' | 'authed';

type Store = {
  /** Session */
  status: Status;
  authed: boolean;
  me: Me | null;
  meId: string | null;
  signIn: (token: string, me: Me) => Promise<void>;
  signOut: (opts?: { remote?: boolean }) => Promise<void>;
  setMe: (me: Me) => void;
  refreshMe: () => Promise<void>;

  interests: CategoryId[];
  setInterests: (c: CategoryId[]) => Promise<void>;
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => void;

  /** Interactions, affichées immédiatement puis confirmées par l'API (mise à jour optimiste). */
  likeState: (post: Post) => { liked: boolean; likes: number };
  toggleLike: (post: Post) => void;
  isSaved: (post: Post) => boolean;
  toggleSave: (post: Post) => void;
  isFollowing: (user: Pick<UserSummary, 'id' | 'isFollowing'>) => boolean;
  toggleFollow: (user: Pick<UserSummary, 'id' | 'isFollowing'>) => void;

  /** Brouillons locaux (rédaction possible sans connexion). */
  drafts: Draft[];
  addDraft: (d: Omit<Draft, 'id' | 'savedAt'>) => void;
};

const Ctx = createContext<Store | null>(null);

const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const tap = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMeState] = useState<Me | null>(null);
  const [likes, setLikes] = useState<Record<string, { liked: boolean; likes: number }>>({});
  const [saves, setSaves] = useState<Record<string, boolean>>({});
  const [follows, setFollows] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const busy = useRef(new Set<string>());

  const resetLocal = useCallback(() => {
    setLikes({});
    setSaves({});
    setFollows({});
  }, []);

  const signOut = useCallback(
    async ({ remote = true }: { remote?: boolean } = {}) => {
      if (remote) authApi.logout().catch(() => undefined);
      await tokenStore.clear();
      setMeState(null);
      resetLocal();
      qc.clear();
      setStatus('guest');
    },
    [qc, resetLocal],
  );

  // Démarrage : jeton enregistré → on recharge le compte.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut({ remote: false });
      router.replace('/(auth)/welcome');
    });
    (async () => {
      let t = await tokenStore.load();
      // Raccourci de démonstration (web, développement) : ?demo=1 connecte le compte de démo.
      if (!t && __DEV__ && Platform.OS === 'web' && typeof window !== 'undefined' && window.location.search.includes('demo=1')) {
        try {
          const res = await authApi.login('japhet.lbk', 'password');
          await tokenStore.save(res.token);
          t = res.token;
        } catch {
          /* API absente : on reste invité */
        }
      }
      if (!t) return setStatus('guest');
      try {
        setMeState(await meApi.get());
        setStatus('authed');
      } catch (e: any) {
        if (e?.status === 401) await tokenStore.clear();
        setStatus('guest');
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(
    async (token: string, user: Me) => {
      await tokenStore.save(token);
      resetLocal();
      qc.clear();
      setMeState(user);
      setStatus('authed');
    },
    [qc, resetLocal],
  );

  const refreshMe = useCallback(async () => {
    setMeState(await meApi.get());
  }, []);

  const setInterests = useCallback(async (c: CategoryId[]) => {
    setMeState(await meApi.interests(c));
  }, []);

  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(me?.settings ?? {}) }), [me?.settings]);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      if (!me) return;
      const previous = me;
      setMeState({ ...me, settings: { ...settings, ...patch } });
      meApi.settings(patch).then(setMeState).catch((e) => {
        setMeState(previous);
        Alert.alert('Réglage non enregistré', errorMessage(e));
      });
    },
    [me, settings],
  );

  /* ───── J'aime ───── */
  const likeState = useCallback((post: Post) => likes[post.id] ?? { liked: !!post.liked, likes: post.likes }, [likes]);

  const toggleLike = useCallback(
    (post: Post) => {
      if (busy.current.has(`like-${post.id}`)) return;
      tap();
      const cur = likes[post.id] ?? { liked: !!post.liked, likes: post.likes };
      const next = { liked: !cur.liked, likes: Math.max(0, cur.likes + (cur.liked ? -1 : 1)) };
      setLikes((m) => ({ ...m, [post.id]: next }));
      busy.current.add(`like-${post.id}`);
      (next.liked ? postsApi.like(post.id) : postsApi.unlike(post.id))
        .then((r) => setLikes((m) => ({ ...m, [post.id]: { liked: r.liked, likes: r.likes } })))
        .catch(() => setLikes((m) => ({ ...m, [post.id]: cur })))
        .finally(() => busy.current.delete(`like-${post.id}`));
    },
    [likes],
  );

  /* ───── Enregistrer ───── */
  const isSaved = useCallback((post: Post) => saves[post.id] ?? !!post.saved, [saves]);
  const toggleSave = useCallback(
    (post: Post) => {
      const cur = saves[post.id] ?? !!post.saved;
      setSaves((m) => ({ ...m, [post.id]: !cur }));
      (cur ? postsApi.unsave(post.id) : postsApi.save(post.id))
        .then(() => qc.invalidateQueries({ queryKey: ['saved'] }))
        .catch(() => setSaves((m) => ({ ...m, [post.id]: cur })));
    },
    [saves, qc],
  );

  /* ───── Suivre ───── */
  const isFollowing = useCallback((u: Pick<UserSummary, 'id' | 'isFollowing'>) => follows[u.id] ?? !!u.isFollowing, [follows]);
  const toggleFollow = useCallback(
    (u: Pick<UserSummary, 'id' | 'isFollowing'>) => {
      const cur = follows[u.id] ?? !!u.isFollowing;
      setFollows((m) => ({ ...m, [u.id]: !cur }));
      (cur ? usersApi.unfollow(u.id) : usersApi.follow(u.id))
        .then(() => {
          qc.invalidateQueries({ queryKey: ['feed', 'following'] });
          qc.invalidateQueries({ queryKey: ['user'] });
        })
        .catch(() => setFollows((m) => ({ ...m, [u.id]: cur })));
    },
    [follows, qc],
  );

  const addDraft: Store['addDraft'] = useCallback((d) => {
    setDrafts((list) => [{ ...d, id: String(Date.now()), savedAt: `aujourd’hui, ${nowHHMM()}` }, ...list]);
  }, []);

  const value = useMemo<Store>(
    () => ({
      status,
      authed: status === 'authed',
      me,
      meId: me?.id ?? null,
      signIn,
      signOut,
      setMe: setMeState,
      refreshMe,
      interests: me?.interests ?? [],
      setInterests,
      settings,
      updateSettings,
      likeState,
      toggleLike,
      isSaved,
      toggleSave,
      isFollowing,
      toggleFollow,
      drafts,
      addDraft,
    }),
    [status, me, signIn, signOut, refreshMe, setInterests, settings, updateSettings, likeState, toggleLike, isSaved, toggleSave, isFollowing, toggleFollow, drafts, addDraft],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp doit être utilisé dans AppStoreProvider');
  return v;
}

/** Compte connecté (garanti non nul dans les écrans protégés). */
export function useMe(): Me {
  const { me } = useApp();
  if (!me) throw new Error('useMe appelé sans session');
  return me;
}
