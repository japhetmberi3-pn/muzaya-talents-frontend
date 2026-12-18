import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { palettes, themeMeta, type Palette } from './palettes';

export type ThemeName = keyof typeof palettes;
export type ThemePref = ThemeName | 'system';

type ThemeCtx = {
  colors: Palette;
  name: ThemeName;
  isDark: boolean;
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
};

const STORAGE_KEY = 'muzaya.theme';
const PREFS: ThemePref[] = ['system', 'papier', 'nuit', 'foret'];

/**
 * Mémorisation du choix. Sur le web : localStorage.
 * Sur téléphone, le choix reste en mémoire le temps de la session
 * (à brancher sur @react-native-async-storage/async-storage une fois installé).
 */
const storage = {
  read(): ThemePref | null {
    try {
      const v = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      return v && (PREFS as string[]).includes(v) ? (v as ThemePref) : null;
    } catch {
      return null;
    }
  },
  write(p: ThemePref) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, p);
    } catch {
      /* stockage indisponible : on garde le choix en mémoire */
    }
  },
};

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>('system');

  useEffect(() => {
    const saved = storage.read();
    if (saved) setPrefState(saved);
  }, []);

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    storage.write(p);
  }, []);

  const name: ThemeName = pref === 'system' ? (system === 'dark' ? 'nuit' : 'papier') : pref;

  const value = useMemo<ThemeCtx>(
    () => ({ colors: palettes[name], name, isDark: themeMeta[name].dark, pref, setPref }),
    [name, pref, setPref],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme doit être utilisé dans <ThemeProvider>');
  return v;
}

/**
 * Feuille de styles dépendante du thème, calculée une seule fois par thème.
 *   const useStyles = makeStyles((colors) => ({ root: { backgroundColor: colors.paper } }));
 *   const styles = useStyles();
 */
type NamedStyles = { [key: string]: ViewStyle | TextStyle | ImageStyle };

export function makeStyles<S extends NamedStyles>(factory: (colors: Palette) => S & NamedStyles) {
  const cache = new Map<ThemeName, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const { name, colors } = useTheme();
    let s = cache.get(name);
    if (!s) {
      s = StyleSheet.create(factory(colors));
      cache.set(name, s);
    }
    return s;
  };
}
