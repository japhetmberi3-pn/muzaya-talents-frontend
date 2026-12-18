# Muzaya Talents — application mobile (front)

Réseau social professionnel et créatif pour les talents du Congo.
Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router.

> L'app est branchée sur l'API Laravel du projet voisin [`../muzaya-talents-backend`](../muzaya-talents-backend/README.md) :
> comptes, fil, publications, messagerie, notifications et signalements passent par elle.

## Lancer

Deux terminaux : l'API, puis l'app.

```bash
# 1. API (voir ../muzaya-talents-backend/README.md pour la première installation)
cd ../muzaya-talents-backend && php artisan serve                  # navigateur seulement
cd ../muzaya-talents-backend && php artisan serve --host=0.0.0.0   # pour tester sur un téléphone (même Wi-Fi)

# 2. App
npm install
npx expo start          # puis scanner le QR code avec Expo Go
npx expo start --web    # aperçu navigateur
```

L'adresse de l'API est trouvée automatiquement : `localhost:8010` sur le web, l'IP de l'ordinateur
(celle d'Expo) sur téléphone. Pour une autre adresse : `EXPO_PUBLIC_API_URL=https://api.exemple.cg/api/v1`.

Compte de démo : `japhet.lbk` / `password`. Sur le web en développement, `?demo=1` dans l'URL connecte ce compte.

## Données

- `src/api/client.ts` : requêtes, jeton (SecureStore sur mobile), erreurs en français.
- `src/api/index.ts` : toutes les routes de l'API, typées avec `src/data/types.ts`.
- `src/store/app-store.tsx` : session (compte connecté, réglages) et mises à jour optimistes
  (j'aime, enregistrer, suivre : affichage immédiat, annulé si l'API refuse).
- TanStack Query met en cache les fils, profils, conversations… (moins de données consommées).

## Direction visuelle

- **Palette « papier, encre, latérite »** : fond papier `#F3EEE4`, encre `#1A1712`, accent latérite `#C2462A`,
  forêt, ocre et fleuve en couleurs secondaires (`src/theme/index.ts`).
- **Typographie** : Fraunces (titres, italiques éditoriales) + Manrope (interface).
- **Avatars en monogrammes** colorés, plutôt que des photos inventées.
- Économie de données activée par défaut : vidéos lancées à la demande, bandeau d'information, réglage de qualité.

## Écrans

| Route | Écran |
|---|---|
| `(auth)/welcome` | Accueil non connecté |
| `(auth)/login`, `register`, `forgot`, `interests` | Connexion e-mail/téléphone, inscription en 3 étapes (type de compte, identité, code OTP), choix des domaines |
| `(tabs)/index` | Fil : Pour toi / Abonnements / Par domaine, vidéos du moment, talents à suivre |
| `(tabs)/discover` | Recherche avec filtres (type, ville, domaine), domaines, tendances, réalisations, lien ZAOKI |
| `(tabs)/create` + `compose/[type]` | Publier : réalisation, vidéo, photos, article, demande de collaboration, brouillons |
| `(tabs)/messages` + `chat/[id]` | Conversations, filtres, discussion |
| `(tabs)/profile`, `profile/[username]` | Profil : publications, réalisations, à propos, progression du profil |
| `reels` | Vidéos verticales plein écran (balayage, double-tap j'aime) |
| `post/[id]`, `article/[id]` | Détail + commentaires/réponses, lecture d'article |
| `notifications`, `settings`, `edit-profile`, `report` | Activité, paramètres (données, notifications, sécurité), édition, signalement |

## Structure

```
src/
  app/          routes Expo Router
  components/   ui.tsx (primitives), PostCard, ProfileView, TalentCard, Wordmark, auth
  data/         types + données de démo
  store/        état local (likes, abonnements, messages, brouillons, réglages)
  theme/        couleurs, polices, espacements
```

## API (backend Laravel)

L'API se trouve dans [`../muzaya-talents-backend`](../muzaya-talents-backend/README.md) : Laravel 13, MySQL, Sanctum. Elle tourne sur `http://localhost:8010/api/v1`
et renvoie les mêmes formes de données que `src/data/types.ts`.

```bash
cd ../muzaya-talents-backend && php artisan serve   # comptes de démo : japhet.lbk / password
```

## À faire ensuite

- Messagerie en temps réel (Reverb) : aujourd'hui, la conversation se rafraîchit toutes les 5 s.
- File d'envoi hors-ligne : les brouillons restent sur l'appareil, sans envoi automatique au retour du réseau.
- Remplacer les images de démonstration (picsum.photos) par de vraies photos de talents.
- Connexion Google et tableau de bord d'administration web.
# muzaya-talents-frontend
