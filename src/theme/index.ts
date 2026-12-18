/**
 * Muzaya — système visuel
 * Trois couleurs : vert forêt (principal), jaune safran (accent), blanc cassé (fond).
 * Sobres et liées au Congo (la forêt du bassin, le soleil), sans copier le drapeau.
 *
 * Trois ambiances partagent les mêmes noms de couleurs (jetons) :
 *  - papier : le jour, papier journal et encre ;
 *  - nuit   : brun-noir chaud, texte crème ;
 *  - foret  : vert profond de la forêt, accents ocre et latérite.
 *
 * Dans un composant : `const { colors } = useTheme()`.
 * Pour une feuille de styles : `const useStyles = makeStyles((colors) => ({ ... }))`
 * puis `const styles = useStyles()` dans le composant.
 */

export { ThemeProvider, useTheme, makeStyles } from './theme-context';
export type { ThemeName, ThemePref } from './theme-context';
export { palettes, themeMeta } from './palettes';
export type { Palette } from './palettes';

export const fonts = {
  display: 'Fraunces_700Bold',
  displaySemi: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_500Medium_Italic',
  displayBlackItalic: 'Fraunces_800ExtraBold_Italic',
  body: 'Manrope_500Medium',
  bodyRegular: 'Manrope_400Regular',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
  bodyHeavy: 'Manrope_800ExtraBold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

export const radius = { sm: 6, md: 10, lg: 16, xl: 22, pill: 999 } as const;

/** Couleurs de monogramme pour les avatars (pas de photos inventées). Identiques dans tous les thèmes. */
export const monogramPalette = [
  { bg: '#1F6B52', fg: '#FFFFFF' },
  { bg: '#17453B', fg: '#F6F4EF' },
  { bg: '#E8A33D', fg: '#14231E' },
  { bg: '#DCEBE4', fg: '#17453B' },
  { bg: '#FBEBCF', fg: '#8A5A0B' },
  { bg: '#33433D', fg: '#F6F4EF' },
] as const;
