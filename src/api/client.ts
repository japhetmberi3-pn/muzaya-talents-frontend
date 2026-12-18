import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Adresse de l'API.
 *  - EXPO_PUBLIC_API_URL si défini (production, préproduction) ;
 *  - sinon, en développement : la machine qui sert l'app Expo, port 8010
 *    (sur téléphone, c'est l'IP locale de l'ordinateur ; sur le web, localhost).
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') return `${window.location.protocol}//${window.location.hostname}:8010/api/v1`;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:8010/api/v1`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:8010/api/v1' : 'http://localhost:8010/api/v1';
}

export const API_URL = resolveApiUrl();

/* ───────── Jeton (stockage chiffré sur mobile) ───────── */

const TOKEN_KEY = 'muzaya.token';
let token: string | null = null;
let loaded: Promise<string | null> | null = null;

export const tokenStore = {
  get: () => token,
  /** Relit le jeton enregistré (une seule fois ; les requêtes attendent cette lecture). */
  load(): Promise<string | null> {
    loaded ??= (async () => {
      try {
        token = Platform.OS === 'web' ? window.localStorage.getItem(TOKEN_KEY) : await SecureStore.getItemAsync(TOKEN_KEY);
      } catch {
        token = null;
      }
      return token;
    })();
    return loaded;
  },
  async save(t: string) {
    token = t;
    try {
      if (Platform.OS === 'web') window.localStorage.setItem(TOKEN_KEY, t);
      else await SecureStore.setItemAsync(TOKEN_KEY, t);
    } catch {
      /* le jeton reste en mémoire pour la session */
    }
  },
  async clear() {
    token = null;
    try {
      if (Platform.OS === 'web') window.localStorage.removeItem(TOKEN_KEY);
      else await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch {
      /* rien à faire */
    }
  },
};

/* ───────── Erreurs ───────── */

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Record<string, string[]> = {},
    public code?: string,
  ) {
    super(message);
  }

  /** Premier message d'erreur d'un champ, sinon le message général. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }

  get isNetwork() {
    return this.status === 0;
  }
}

export const errorMessage = (e: unknown, fallback = 'Une erreur est survenue.') => {
  if (e instanceof ApiError) {
    const first = Object.values(e.errors)[0]?.[0];
    return first ?? e.message ?? fallback;
  }
  return fallback;
};

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

/* ───────── Requêtes ───────── */

type Query = Record<string, string | number | boolean | undefined | null | (string | number)[]>;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
  form?: FormData;
  signal?: AbortSignal;
};

const toQueryString = (q?: Query) => {
  if (!q) return '';
  const parts: string[] = [];
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((x) => parts.push(`${encodeURIComponent(k)}[]=${encodeURIComponent(String(x))}`));
    else parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
};

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  await tokenStore.load(); // au démarrage, pas de requête avant d'avoir relu le jeton
  const sentToken = token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/${path.replace(/^\//, '')}${toQueryString(opts.query)}`, {
      method: opts.method ?? (body ? 'POST' : 'GET'),
      headers,
      body,
      signal: opts.signal,
    });
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifie ta connexion.', 0);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    // Session expirée ou révoquée : seulement si le jeton refusé est toujours celui en cours.
    if (res.status === 401 && sentToken && sentToken === token) onUnauthorized?.();
    const message =
      data?.message && res.status !== 500
        ? data.message
        : res.status === 429
          ? 'Trop de tentatives. Patiente un instant.'
          : res.status >= 500
            ? 'Le serveur a rencontré un problème. Réessaie plus tard.'
            : 'Requête refusée.';
    throw new ApiError(message, res.status, data?.errors ?? {}, data?.code);
  }
  return data as T;
}

/** Ajoute un fichier local (image choisie) à un FormData, sur mobile comme sur le web. */
export async function appendFile(form: FormData, field: string, file: { uri: string; name?: string; mimeType?: string | null }) {
  const name = file.name ?? file.uri.split('/').pop() ?? 'fichier';
  const type = file.mimeType ?? (name.endsWith('.png') ? 'image/png' : name.match(/\.(mp4|mov)$/i) ? 'video/mp4' : 'image/jpeg');
  if (Platform.OS === 'web') {
    const blob = await (await fetch(file.uri)).blob();
    form.append(field, blob, name);
  } else {
    form.append(field, { uri: file.uri, name, type } as unknown as Blob);
  }
}
