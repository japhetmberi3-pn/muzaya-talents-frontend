export type Palette = {
  /** Fond de l'écran. */
  paper: string;
  /** Cartes, champs, feuilles posées sur le fond. */
  surface: string;
  /** Zones en creux (boutons doux, pistes). */
  sunken: string;
  /** Texte principal ; aussi fond des boutons « encre » (texte `paper` dessus). */
  ink: string;
  inkSoft: string;
  muted: string;
  faint: string;
  line: string;
  lineStrong: string;

  /** Accent principal. Le texte posé dessus utilise `onAccent`. */
  laterite: string;
  lateriteSoft: string;
  onAccent: string;
  forest: string;
  forestSoft: string;
  ochre: string;
  ochreSoft: string;
  /** Ocre lisible comme texte (étiquettes « Recherche », contexte de chat). */
  ochreInk: string;
  river: string;
  riverSoft: string;

  /** Pastille « en ligne ». */
  online: string;
  danger: string;
  overlay: string;

  /** Texte et icônes posés sur une photo ou une vidéo : toujours clairs. */
  onMedia: string;
  white: string;
  black: string;
};

const fixed = {
  onMedia: '#FBF8F2',
  white: '#FFFFFF',
  black: '#000000',
} as const;

/**
 * Trois couleurs, pas plus :
 *   vert forêt  — couleur principale (boutons, liens, onglet actif) ;
 *   jaune safran — accent (Publier, j'aime, collaborations) ;
 *   blanc cassé — fond.
 * Le reste (texte, lignes, gris) en dérive. Le rouge `danger` est réservé aux erreurs.
 *
 * Les noms des jetons (laterite, ochre, river…) sont conservés car l'API les utilise
 * pour colorer les domaines : seules leurs valeurs changent.
 */
export const palettes = {
  papier: {
    paper: '#F6F4EF',
    surface: '#FFFFFF',
    sunken: '#ECE9E2',
    ink: '#14231E',
    inkSoft: '#33433D',
    muted: '#66736D',
    faint: '#9AA49F',
    line: '#E3E0D8',
    lineStrong: '#CFCBC1',

    // Vert forêt (principal)
    laterite: '#1F6B52',
    lateriteSoft: '#DCEBE4',
    onAccent: '#FFFFFF',
    forest: '#17453B',
    forestSoft: '#E2EDE8',
    river: '#1F6B52',
    riverSoft: '#DCEBE4',
    // Jaune safran (accent)
    ochre: '#E8A33D',
    ochreSoft: '#FBEBCF',
    ochreInk: '#8A5A0B',

    online: '#2E9E6B',
    danger: '#B3261E',
    overlay: 'rgba(10,20,16,0.55)',
    ...fixed,
  },
  nuit: {
    paper: '#0F1513',
    surface: '#161E1B',
    sunken: '#1E2925',
    ink: '#ECEFEA',
    inkSoft: '#C9D1CC',
    muted: '#93A099',
    faint: '#5E6B65',
    line: '#24302B',
    lineStrong: '#34423C',

    laterite: '#4FB38A',
    lateriteSoft: '#17302A',
    onAccent: '#08130F',
    forest: '#7CC4A4',
    forestSoft: '#183028',
    river: '#4FB38A',
    riverSoft: '#17302A',
    ochre: '#F0B44C',
    ochreSoft: '#3A2E15',
    ochreInk: '#F3C46E',

    online: '#4FB38A',
    danger: '#F0776C',
    overlay: 'rgba(0,0,0,0.65)',
    ...fixed,
  },
  foret: {
    paper: '#0E2A22',
    surface: '#14352B',
    sunken: '#1B4135',
    ink: '#F3F1E8',
    inkSoft: '#D3DAD2',
    muted: '#9DB3A8',
    faint: '#62806F',
    line: '#1F473A',
    lineStrong: '#2D5A4A',

    // Sur fond vert, le safran devient la couleur d'action.
    laterite: '#F0B44C',
    lateriteSoft: '#3C3417',
    onAccent: '#1A1405',
    forest: '#8FD0B0',
    forestSoft: '#1D4A3C',
    river: '#8FD0B0',
    riverSoft: '#1D4A3C',
    ochre: '#F0B44C',
    ochreSoft: '#3C3417',
    ochreInk: '#F4C56E',

    online: '#5EC583',
    danger: '#F2786D',
    overlay: 'rgba(3,14,9,0.65)',
    ...fixed,
  },
} satisfies Record<'papier' | 'nuit' | 'foret', Palette>;

export const themeMeta = {
  papier: { label: 'Clair', hint: 'Blanc cassé, vert forêt et safran', dark: false },
  nuit: { label: 'Nuit', hint: 'Sombre, vert et safran', dark: true },
  foret: { label: 'Forêt', hint: 'Vert profond, accents safran', dark: true },
} as const;
