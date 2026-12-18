import type { Category, CategoryId } from './types';

/**
 * Domaines artistiques connus de l'app (affichage immédiat, même hors ligne).
 * La liste à jour — et le nombre de talents — vient de l'API (`useCategories`).
 */
export const categories: Category[] = [
  { id: 'musique', label: 'Musique', short: 'Musique', icon: 'music', tint: 'ochre', soft: 'ochreSoft', talents: 0 },
  { id: 'arts', label: 'Arts visuels', short: 'Arts visuels', icon: 'image', tint: 'laterite', soft: 'lateriteSoft', talents: 0 },
  { id: 'photographie', label: 'Photographie', short: 'Photo', icon: 'camera', tint: 'ink', soft: 'sunken', talents: 0 },
  { id: 'audiovisuel', label: 'Cinéma & vidéo', short: 'Cinéma', icon: 'film', tint: 'river', soft: 'riverSoft', talents: 0 },
  { id: 'danse', label: 'Danse', short: 'Danse', icon: 'activity', tint: 'ochre', soft: 'ochreSoft', talents: 0 },
  { id: 'scene', label: 'Théâtre & humour', short: 'Théâtre', icon: 'star', tint: 'laterite', soft: 'lateriteSoft', talents: 0 },
  { id: 'mode', label: 'Mode & stylisme', short: 'Mode', icon: 'scissors', tint: 'forest', soft: 'forestSoft', talents: 0 },
  { id: 'ecriture', label: 'Écriture & slam', short: 'Écriture', icon: 'feather', tint: 'river', soft: 'riverSoft', talents: 0 },
  { id: 'artisanat', label: 'Sculpture & artisanat d’art', short: 'Sculpture', icon: 'box', tint: 'ochre', soft: 'ochreSoft', talents: 0 },
  { id: 'design', label: 'Design graphique', short: 'Design', icon: 'pen-tool', tint: 'forest', soft: 'forestSoft', talents: 0 },
];

const fallback: Category = { id: 'musique', label: '', short: '', icon: 'circle', tint: 'inkSoft', soft: 'sunken', talents: 0 };

/** Catégorie par identifiant. Domaine ajouté par l'administration : style neutre. Aucun domaine : libellé vide. */
export const categoryById = (id: CategoryId | string | null | undefined, list: Category[] = categories): Category =>
  list.find((c) => c.id === id) ?? categories.find((c) => c.id === id) ?? (id ? { ...fallback, id: id as CategoryId, label: String(id), short: String(id) } : fallback);
