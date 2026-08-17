# SportApp

App perso de suivi sportif : configuration de séances par intervalles (façon Tabata/HIIT), exécution avec minuteur et signaux sonores, historique des séances en base cloud. Pensée pour être le pendant "sport" de l'app de gestion financière déjà déployée (Next.js + Vercel + DB cloud).

## 1. Vision produit

- Se connecter, choisir un sport/activité.
- Configurer librement une séance : une suite de **blocs**, chaque bloc = un exercice répété en rounds, avec un temps de travail, un repos entre chaque round, et un repos avant de passer au bloc suivant.
  Exemple : bloc "Corde à sauter", 10 rounds, 40s travail / 20s repos entre rounds, puis 1min de repos avant le bloc suivant.
- Lancer la séance : minuteur automatique qui déroule tous les blocs/rounds, avec des sons :
  - le repos commence
  - le travail reprend
  - alerte 5s avant la fin du travail (repos qui approche)
  - alerte 5s avant la fin du repos (travail qui reprend)
- Historique des séances effectuées, sauvegardé en base.
- **V2 (démarrée le 2026-08-07)** : suggestions de progression personnalisées (voir §7) — après une séance déjà effectuée, propose d'augmenter le temps de travail de +5%/+10%/personnalisé. Bibliothèque d'exercices Callisthénie avec GIFs de démonstration.

## 2. Décisions verrouillées

- **Stack** : Next.js (App Router, TypeScript) + Tailwind CSS.
- **Hébergement** : Vercel.
- **Base de données / Auth** : Supabase (Postgres + Supabase Auth).
- **Authentification** : email + mot de passe.
- **Design** : thème sombre "sport-tech" — fond sombre, accents néon (vert/orange), gros chiffres pour l'affichage du timer. Inspiration Freeletics / Nike Training Club.
- **Portée V1** : configurateur de séance + moteur de timer + sons + historique. Pas de suggestions automatiques en V1 (repoussé en V2).
- **Sons** : générés à la volée avec l'API Web Audio (oscillateurs), pas de fichiers audio à héberger.
- **Timer** : basé sur des timestamps (pas de décompte `setInterval` naïf), pour rester fiable même si l'onglet passe en arrière-plan.
- **Écran actif** : Screen Wake Lock activé pendant une séance pour empêcher l'écran de s'éteindre.

## 3. Modèle de données (résumé)

Voir `supabase/schema.sql` pour le détail complet (colonnes, contraintes, RLS).

- `sports` — catalogue d'activités (seedées + perso).
- `workout_templates` — une séance configurée par l'utilisateur.
- `template_blocks` — les blocs ordonnés d'un template (exercice, rounds, travail, repos entre rounds, repos après le bloc). Table relationnelle avec `position`, pas de JSONB, pour permettre des contraintes et des agrégations SQL futures. Colonne `exercise_slug` (nullable, depuis le 2026-08-07) : référence optionnelle vers `src/lib/exercises/exerciseLibrary.ts` (1323 mouvements, tout matériel confondu depuis le 2026-08-17 — voir §4) pour afficher un GIF de démonstration. Colonnes `work_mode` (`'duration' | 'reps'`, depuis le 2026-08-16) + `work_reps` : un bloc peut être chronométré (`work_seconds`) ou basé sur un nombre de répétitions.
- `user_equipment_settings` (depuis le 2026-08-17) — une ligne par utilisateur, `owned_equipment text[]` (sous-ensemble du type `Equipment`). Filtre la bibliothèque d'exercices : seuls les mouvements au poids du corps + ceux du matériel possédé sont proposés dans le picker.
- `workout_sessions` — historique, une ligne par exécution d'un template (statut, durées).
- `session_block_results` — détail par bloc pour une session donnée, en copie figée (snapshot) des valeurs du bloc au moment de l'exécution, indépendant du template (qui peut être modifié/supprimé après coup). C'est cette table qui alimentera la V2.
- `run_sessions` (depuis le 2026-08-17) — sorties de course à pied géolocalisées, indépendantes du système blocs/rounds/timer (une course se suit en continu, pas par intervalles). Colonnes : `distance_meters`, `duration_seconds`, `elevation_gain_meters` (nullable — voir §4), et `route` en JSONB (`[{lat, lng, alt, t}]`, tracé complet, pas de table de points séparée vu le volume trivial pour un usage perso).

Toutes les tables ont une Row Level Security activée : chaque utilisateur ne voit/modifie que ses propres données.

## 4. Notes d'architecture

- **Next.js 16** : le projet scaffoldé utilise Next.js 16, qui a des changements cassants par rapport à ce que tu connais peut-être (voir `AGENTS.md` à la racine, lu automatiquement en début de session). Le plus important pour ce repo : `middleware.ts` est renommé `proxy.ts` (export `proxy()` au lieu de `middleware()`), et `cookies()`/`headers()`/`params`/`searchParams` sont désormais **toujours asynchrones** (`await` obligatoire, plus de mode sync). Tailwind v4 est utilisé en mode "CSS-first" (pas de `tailwind.config.ts`, tout se configure dans `src/app/globals.css` via `@theme inline`).
- Moteur de timer dans `src/lib/timer/engine.ts` : logique pure TypeScript, sans React, pilotée par timestamps (jamais de décompte `setInterval` naïf). `buildTimeline.ts` transforme les blocs d'un template en une liste plate de "phases" (travail / repos entre rounds / repos après bloc) parcourue par le moteur. Le hook `src/hooks/useTimerEngine.ts` pilote la boucle de tick (250ms), la resynchronisation sur `visibilitychange`, et le Screen Wake Lock.
- Sons dans `src/lib/audio/cues.ts` : 4 tonalités distinctes générées via Web Audio (oscillateurs, aucun fichier audio), déclenchées à partir du même tick que l'affichage du timer. Préférence son on/off lue via `useSyncExternalStore` (`src/hooks/useAudioPreference.ts`) pour éviter les soucis d'hydratation avec `localStorage`.
- Auth via `@supabase/ssr` : `src/lib/supabase/client.ts` (navigateur), `src/lib/supabase/server.ts` (Server Components, `cookies()` async), `src/lib/supabase/proxy.ts` + `src/proxy.ts` (rafraîchissement de session + redirections à chaque requête). Garde-fou supplémentaire dans `src/app/(app)/layout.tsx`.
- CRUD Templates : `src/components/templates/TemplateForm.tsx` — à l'enregistrement, les blocs existants sont supprimés puis réinsérés avec leur `position` (pas de diff, plus simple et suffisant à cette échelle).
- Persistance de séance : `src/lib/sessions/persistSession.ts`, appelé depuis `RunScreen` à la complétion ou à l'abandon ; calcule `rounds_completed` par bloc à partir de l'index de phase atteint dans la timeline.
- Séances d'exemple pour un nouveau compte : `src/lib/templates/defaultTemplates.ts` (données) + `seedDefaultTemplates.ts` (insertion), déclenché depuis `dashboard/page.tsx` quand l'utilisateur n'a encore aucune séance, protégé contre les doublons par la table `user_onboarding` (clé primaire `user_id`, insertion atomique).
- Bibliothèque d'exercices : `src/lib/exercises/exerciseLibrary.ts` (généré, 1323 mouvements — voir `scripts/generate-exercise-library.mjs` pour régénérer) + `handWrittenExercises.ts` (69 entrées curées à la main, source de vérité éditée directement, jamais écrasée par le générateur). Filtrée par matériel possédé (`user_equipment_settings`, réglable sur `/settings` via `EquipmentCard.tsx`) dans `ExercisePickerModal.tsx`, activé pour les sports Callisthénie et Renforcement musculaire.
- **Course à pied GPS** (`src/lib/running/`, `src/components/running/`, routes `/run-gps*`) : `geo.ts` (distance haversine) + `computeRunStats.ts` (distance/allure/splits par km/dénivelé, fonctions pures sans React) alimentent à la fois le suivi live et la page de détail (recalculés à l'affichage à partir du `route` stocké, pas mis en cache). Carte via `leaflet` + `react-leaflet` (première dépendance UI externe du projet), tuiles sombres CartoDB `dark_all` (gratuites, sans clé) pour rester cohérent avec le thème. `RunMap.tsx` doit être chargé en client-only (`next/dynamic({ ssr: false })`, Leaflet a besoin de `window`) — comme ce `ssr: false` n'est permis que depuis un Client Component (pas un Server Component), `RunDetailMap.tsx` sert de petit wrapper client pour la page détail (Server Component), pendant que `RunTracker.tsx` (déjà client) fait son propre import dynamique pour l'écran d'enregistrement.
  - **Limites assumées** : l'altitude GPS d'un téléphone est souvent absente/peu fiable (surtout iOS Safari) — `elevation_gain_meters` est `null` (affiché "—") si moins de 50% des points ont une altitude exploitable, plutôt que d'inventer un chiffre. Les sorties GPS ne sont **pas encore** intégrées aux agrégats de `/stats` (grille d'activité, courbe par sport, records) qui ne lisent que `workout_sessions` — portée volontairement limitée pour ce lot, voir §8.
  - **Écran éteint pendant une course = pas possible** (question posée par l'utilisateur le 2026-08-17, pas un bug) : le Wake Lock déjà utilisé (`RunTracker.tsx`, même mécanisme que le timer) empêche l'écran de s'éteindre **automatiquement** par inactivité — mais si l'utilisateur éteint l'écran manuellement (bouton power) ou que le tél. verrouille, iOS Safari **suspend l'exécution JS** de l'onglet/PWA en quelques secondes : `watchPosition` cesse de livrer des positions tant que l'écran n'est pas rallumé. C'est une restriction du moteur WebKit sur iOS (pas de "background location" pour les apps web), qui s'applique à toute PWA, pas seulement celle-ci — Android est un peu plus tolérant mais pas fiable non plus au-delà de quelques minutes. La seule vraie solution serait une app native (Swift + `CLLocationManager` en mode background), hors de portée d'une web app Next.js. Recommandation donnée à l'utilisateur : garder l'écran allumé mais baisser la luminosité au minimum pour économiser la batterie pendant la course.

## 5. Variables d'environnement

À définir dans `.env.local` (voir `.env.example`) :
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Ces valeurs viennent du dashboard Supabase du projet créé pour cette app (Project Settings → API).

## 6. État actuel / checklist

- [x] README initial
- [x] Scaffold Next.js 16 (App Router, TypeScript, Tailwind v4) + git init
- [x] Schéma SQL Supabase (`supabase/schema.sql`, exécuté sur le vrai projet)
- [x] Câblage clients Supabase + `src/proxy.ts` (renommé depuis `middleware.ts`, voir §4)
- [x] Pages login/signup + garde d'auth
- [x] Thème sombre sport-tech + composants UI de base
- [x] CRUD Sports + Templates (builder de blocs avec ajout/suppression/réordonnancement)
- [x] Moteur de timer (engine + buildTimeline) — testé via build/lint, pas de tests unitaires formels
- [x] Module audio (bips générés Web Audio)
- [x] Écran d'exécution `/run` (timer + audio + wake lock)
- [x] Persistance de session (historique)
- [x] Pages historique (liste + détail)
- [x] Dashboard (accueil avec séances + historique récent)
- [x] Projet Supabase réel créé (projet "SportApp", org matheo631's Org) + schéma exécuté
- [x] Déploiement Vercel en production : **https://sportapp-seven.vercel.app**
- [x] Décompte de préparation 10s avant le début de la séance
- [x] Passe de responsive mobile (boutons, dialogues de confirmation, taille du timer)
- [x] PWA installable (manifest + icônes générées + meta Apple) — plein écran après "Ajouter à l'écran d'accueil"
- [x] Préférences personnalisables : son / vibration / décompte vocal (toggles indépendants)
- [x] Navigation par swipe entre les 4 pages du bottom nav
- [x] Page Statistiques (compteurs semaine/mois + graphe 7 jours)
- [x] Animation de transition entre les pages (slide+fade)
- [x] Écran de démarrage (splash) avec logo pendant le chargement initial
- [x] Suggestions de progression personnalisées (+5% / +10% / personnalisé sur le temps de travail)
- [x] Sport Callisthénie + bibliothèque de ~67 mouvements avec GIFs de démonstration
- [x] Code poussé sur GitHub (`matheo631/SportApp`, branche `main`) + connecté au projet Vercel (déploiement de prod automatique à chaque push, voir §7 2026-08-17 suite 5)
- [x] Déploiement via CLI Vercel locale (`vercel deploy --prod --yes`) — remplace l'upload de fichiers via outil MCP, plus fiable pour un projet de cette taille
- [x] Bouton bibliothèque Callisthénie conditionné au sport sélectionné + GIFs agrandis dans le picker
- [x] Mode "Temps" vs "Répétitions" par bloc (exercices de musculation sans minuteur)
- [x] Page Paramètres (`/settings`) avec guide d'installation à l'écran d'accueil (détection iOS / Android / déjà installé)
- [x] Courbe de stats par sport (`/stats`, sélecteur 7/30/90j) avec palette validée via la skill dataviz
- [x] Grille d'activité + panneau "Mes statistiques" (totaux, moyennes, records, séries de jours consécutifs) + flux d'activités enrichi (sport + rounds visibles sans cliquer) — inspiré de Strava
- [x] Minutes toujours visibles (label permanent) sur le graphe en barres `/stats` (avant : uniquement au survol via `title`, invisible sur téléphone)
- [x] Course à pied géolocalisée (`/run-gps`) : suivi live avec carte Leaflet, distance/allure/durée en direct, page détail avec carte + splits par km + profil de dénivelé
- [x] Sélectionner "Course à pied" dans `/templates/new` redirige vers `/run-gps/new`
- [x] Changer le mot de passe depuis `/settings`
- [x] Test de bout en bout sur un vrai compte (inscription → création séance → exécution → historique) — confirmé par l'utilisateur
- [x] Plein écran iOS ("Ajouter à l'écran d'accueil") — testé et validé par l'utilisateur
- [x] Bug corrigé — séances d'exemple créées en double à l'inscription (verrou atomique `user_onboarding`)
- [x] Bibliothèque d'exercices étendue à tout le dataset ExerciseGymGifsDB (1323 mouvements, tout matériel) + filtre par matériel possédé (`/settings`) + picker activé aussi pour "Renforcement musculaire"
- [ ] **Course GPS non testée sur un vrai téléphone en extérieur** — à faire par l'utilisateur (le GPS d'un simulateur/desktop n'est pas représentatif)

## 7. Changelog

### 2026-08-03
- Cadrage du projet avec l'utilisateur (stack, auth, design, portée V1) via questions de clarification.
- Plan d'implémentation validé.
- Création du README initial.
- Scaffold Next.js 16 + Tailwind v4 + Supabase (`@supabase/ssr`), thème sombre sport-tech.
- Écriture du schéma SQL Supabase complet avec RLS (`supabase/schema.sql`).
- Implémentation complète du V1 : auth (login/signup/garde de routes), CRUD sports, CRUD séances (builder de blocs), moteur de timer basé timestamps avec 4 signaux sonores générés (Web Audio), écran d'exécution avec Screen Wake Lock, persistance de séance en historique, pages historique (liste + détail), dashboard.
- Vérifié : `npm run build` et `eslint` passent sans erreur ; smoke-test du serveur de dev (pages statiques login/signup, redirections `/` → `/login`, garde d'auth sur `/dashboard`).
- Pas encore fait : déployer sur Vercel, tester le parcours complet avec un vrai compte.

### 2026-08-03 (suite)
- Création du projet Supabase "SportApp" (org `matheo631's Org`, région `eu-west-1`), dédié à cette app (base séparée de l'app de gestion financière).
- `supabase/schema.sql` exécuté sur la vraie base via un script Node ponctuel (`pg`, hors du repo) utilisant la connection string "Transaction pooler" — les 5 tables et les sports seedés sont confirmés présents.
- `.env.local` renseigné avec la vraie URL et la clé publishable (nouveau format de clés Supabase `sb_publishable_...` — compatible tel quel avec `@supabase/ssr`, aucun changement de code nécessaire).
- Smoke-test de l'API Auth Supabase en direct (endpoint `/auth/v1/signup`) : la clé est acceptée et l'API répond correctement.
- `npm run build` revérifié avec les vraies variables d'environnement : OK.
- Déployé en production sur Vercel via l'outil `deploy_to_vercel` (accès déjà connecté, pas de `vercel login` nécessaire), équipe `matheoblachier-7934's projects`, projet `sportapp`. URL : **https://sportapp-seven.vercel.app**. Déploiement fait par upload direct des fichiers (pas de repo Git connecté à Vercel pour l'instant — `package-lock.json` et `public/` non inclus dans l'upload pour rester léger, sans impact fonctionnel). Variables d'env publiques embarquées via un `.env.production` généré au moment du déploiement.
- Smoke-test post-déploiement : `/` redirige bien vers `/login` (307), `/login` répond 200.
- Reste à faire par l'utilisateur : tester le vrai parcours (inscription, création de séance, exécution, historique) sur l'URL de prod.

### 2026-08-03 (suite 2)
- Ajout d'un **décompte de préparation de 10s** avant le début réel de la séance (nouveau type de phase `"prepare"` dans `lib/timer/types.ts`, injecté par `buildTimeline(blocks, { prepareSeconds: 10 })` uniquement pour l'écran `/run` — les calculs de durée affichés sur les pages templates/dashboard restent inchangés). Pas de son au tout début (juste après le clic sur "Démarrer"), mais l'alerte 5s-avant-la-fin existante se déclenche naturellement pour prévenir que le travail va commencer.
- Passe de responsive mobile : padding horizontal des gros boutons réduit sur petit écran (`Button` taille `lg`), les lignes de confirmation inline (quitter la séance, supprimer une séance) passent en `flex-wrap` pour ne plus risquer de déborder sur les téléphones étroits, taille du chiffre du minuteur légèrement réduite sous le breakpoint `sm`. Aucun changement de palette/typo/composants — uniquement des ajustements de tailles/wrap.
- Redéployé en production (même méthode : upload direct via `deploy_to_vercel`, pas de repo Git).

### 2026-08-03 (suite 3)
- **PWA / plein écran sur téléphone** : `src/app/manifest.ts` (Next file convention, servi à `/manifest.webmanifest`), icônes générées en JSX via `next/og` (`src/app/apple-icon.tsx` 180×180, `src/app/icon-192.png/route.tsx` et `icon-512.png/route.tsx`, pas de fichier image à héberger), `appleWebApp` ajouté aux metadata du root layout. **Important** : visiter l'URL dans Safari affichera toujours la barre d'adresse — le plein écran façon app native ne s'active qu'après **Partager → Sur l'écran d'accueil**, en relançant depuis cette icône. C'est une limite d'iOS, pas de l'app.
  - Bug trouvé et corrigé pendant l'implémentation : le proxy d'auth redirigeait `/manifest.webmanifest` et `/apple-icon` vers `/login` (ils n'étaient pas dans la liste d'exclusion du matcher), ce qui aurait cassé l'icône sur l'écran d'accueil. Ajoutés à l'exclusion dans `src/proxy.ts`.
- **Préférences personnalisables** : refactor en une factory partagée `src/lib/preferences/booleanPreference.ts` (localStorage + pub-sub) + hook générique `useSyncExternalStore`-based `src/hooks/usePreference.ts`, réutilisés pour 3 réglages sur l'écran `/run` : Son (existant, défaut ON), **Vibration** (`src/lib/haptics.ts`, défaut OFF — API non supportée sur Safari iOS, no-op silencieux sur ce navigateur), **Décompte vocal** (`src/lib/voice.ts`, Web Speech API `fr-FR`, défaut OFF — fonctionne sur iOS Safari). Le décompte vocal annonce le nom de l'exercice/"Repos" à chaque changement de phase, et compte "3, 2, 1" à voix haute avant la fin de n'importe quelle phase (logique dans `useTimerEngine.ts`, indépendante du système de cues sonores).
- **Navigation par swipe** : `src/components/nav/SwipeNavigation.tsx`, détecte un swipe horizontal (seuil 60px, tolérance verticale 60px) et navigue entre les 4 pages du bottom nav dans leur ordre (`/dashboard → /templates → /sports → /history`). N'agit que sur ces 4 routes exactes (pas sur les pages de détail/formulaire), pas d'animation de transition ajoutée (design inchangé, juste le geste).
- **Page Statistiques** (`/stats`, lien depuis le dashboard) : compteurs séances/minutes de la semaine et du mois (`src/lib/stats/computeStats.ts`), petit graphe en barres des minutes des 7 derniers jours (`src/components/stats/WeekBarChart.tsx`, SVG/CSS fait main, pas de librairie de graphes). N'est pas un 5ᵉ onglet du bottom nav (garde le modèle à 4 pages pour le swipe).
- Redéployé en production, tout vérifié (build, lint, smoke-tests manifest/icônes/pages protégées).
- **Connexion à un repo Git** : demandée par l'utilisateur mais pas faite — aucun outil `gh`/GitHub disponible dans cet environnement (pas de CLI authentifiée). Le déploiement reste donc par upload direct à chaque changement. Deux options données à l'utilisateur : créer un repo GitHub vide et pousser le code lui-même puis connecter ce repo au projet Vercel `sportapp` depuis leur dashboard (Settings → Git) ; ou fournir un token d'accès pour que ce soit fait depuis une session future.

### 2026-08-07
- Retour utilisateur : le plein écran ne s'active toujours pas — à clarifier avec lui s'il a bien utilisé **Partager → Sur l'écran d'accueil** puis relancé depuis cette icône (ouvrir le lien directement dans Safari affichera toujours la barre d'adresse, c'est une limite d'iOS, pas un bug de l'app). Point resté ouvert en fin de session.
- **Transition de page** : ajout d'une animation slide+fade sur le contenu à chaque navigation (`src/components/nav/PageTransition.tsx`, keyframes CSS dans `globals.css`), inspirée d'une capture d'écran d'app de voyage envoyée par l'utilisateur — décision explicite de ne reprendre que l'animation, pas le design de l'image (confirmé via question de clarification). Direction du slide dérivée de la position dans `TAB_ORDER` (même ordre que `BottomNav`/`SwipeNavigation`) : "backward" glisse depuis la gauche, sinon toujours depuis la droite (y compris retour depuis une page de détail — pas de vraie détection back/forward du routeur, simplification assumée). Respecte `prefers-reduced-motion`.
- Bug de lint corrigé pendant l'implémentation : le pattern classique "dériver un state au changement de prop pendant le render" utilisait une ref, interdit par la règle `react-hooks/refs` de ce projet (Next 16 / React Compiler) — remplacé par un state React supplémentaire (`prevIndex`) au lieu d'une ref.
- Redéployé en production.

### 2026-08-07 (suite)
- Retour utilisateur : le swipe est perçu comme lent, et demande des "pastilles" en bas.
- **Swipe réécrit pour un suivi en temps réel** (`SwipeNavigation.tsx`) : le contenu suit maintenant le doigt pendant le geste (`touchmove` → `translateX` en direct, avec résistance élastique aux extrémités Accueil/Historique), puis anime rapidement (180ms) la sortie complète de la page seulement si le seuil est franchi au relâchement, avant de naviguer — remplace l'ancienne version qui ne réagissait qu'au `touchend`, sans aucun retour visuel pendant le geste (d'où la sensation de lenteur). Snap-back sans navigation si le seuil n'est pas atteint.
- **Pastilles de navigation** (`BottomNav.tsx`) : les petits indicateurs au-dessus des labels sont maintenant visibles en permanence (avant : invisibles sauf onglet actif) et l'onglet actif s'étire en pastille plus large (style page-indicator classique), avec transition douce.
- Redéployé en production.

### 2026-08-07 (suite 2)
- Retour utilisateur : le changement de page met du temps à charger, et la barre de navigation du bas remonte en haut d'écran quand une page a peu de contenu (ex : "Aucune séance").
- **Écrans de chargement** (`loading.tsx`) ajoutés sur `/dashboard`, `/templates`, `/sports`, `/history`, `/stats` avec un composant `Skeleton` réutilisable (`components/ui/Skeleton.tsx`, blocs `animate-pulse`). Next.js les affiche automatiquement pendant que le Server Component va chercher les données Supabase, donnant un retour visuel instantané au lieu d'un écran figé/blanc pendant le chargement — ne réduit pas le temps réel de la requête, mais élimine la sensation d'attente.
- **Bug de hauteur mobile corrigé** : la chaîne `html { height: 100% } → body { min-height: 100% }` ne se résolvait pas de façon fiable sur Safari iOS (bug classique lié à la barre d'adresse dynamique), ce qui faisait que le conteneur ne remplissait pas toujours la vraie hauteur visible de l'écran — sur une page avec peu de contenu, la nav du bas se retrouvait juste après le contenu au lieu d'être collée en bas. Remplacé `min-h-full`/`h-full` par `min-h-dvh` (dynamic viewport height, unit CSS conçue pour ce cas précis sur mobile) dans `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, `src/app/login/page.tsx` et `src/app/signup/page.tsx`.
- Redéployé en production.

### 2026-08-07 (suite 3)
- Retour utilisateur : le bug de nav du bas qui "remonte" sur les pages avec peu de contenu **persistait** malgré le fix `dvh` de la session précédente — ce fix corrigeait un vrai problème mais n'était **pas la cause réelle** de ce bug précis.
- **Vraie cause identifiée et corrigée** : les deux `<div>` wrapper de `SwipeNavigation.tsx` (conteneur des événements tactiles + conteneur de la transformation de swipe) n'avaient **aucune classe `flex`**. Or `<main className="... flex-1 ...">` est rendu comme enfant de ces divs — `flex-1` ne fait rien tant que l'élément n'est pas lui-même un enfant direct d'un parent `display:flex` (la propriété est un no-op sinon). Résultat : la chaîne d'étirement flex partant du layout `(app)` jusqu'à `<main>` était cassée dès qu'on a introduit `SwipeNavigation`, donc le contenu ne prenait que sa hauteur naturelle et la `BottomNav` (élément suivant en flux normal) se retrouvait juste après, avec l'espace vide forcé par `min-h-dvh` du layout qui apparaissait **sous** la nav plutôt que de la pousser en bas. Fix : ajout de `className="flex flex-1 flex-col"` aux deux divs de `SwipeNavigation.tsx`, ce qui restaure la chaîne flex de bout en bout.
- **Écran de démarrage (splash)** : nouveau composant `src/components/branding/Logo.tsx` (SVG double-chevron ">>" blanc puis vert + texte "SportApp", recréé en code à partir d'une image de référence envoyée par l'utilisateur, aucun asset image), affiché plein écran centré par `src/app/loading.tsx` — convention Next.js déclenchée automatiquement comme fallback Suspense pendant le tout premier chargement de l'app (ex : la redirection `/` pendant la vérification d'auth). Limite connue : ce fichier `loading.tsx` racine ne se déclenche que pour ce tout premier chargement — les navigations suivantes utilisent les `loading.tsx` plus spécifiques par page (skeletons, voir suite 2 ci-dessus), pas ce splash. Pas encore confirmé par l'utilisateur si c'est le comportement souhaité pour "pendant tout le chargement".
- Redéployé en production, smoke-testé (`/` → 307, `/login` → 200).

### 2026-08-07 (suite 4)
- **Suggestions de progression personnalisées** (début de la V2) : sur la page détail d'un template déjà exécuté au moins une fois (`workout_sessions` avec `status = 'completed'` et ce `template_id`), une carte `ProgressionSuggestion.tsx` propose +5%, +10% ou un pourcentage personnalisé. L'algorithme (`src/lib/suggestions/computeProgression.ts`, fonction pure) n'augmente que `work_seconds` de chaque bloc (rounds et repos inchangés), avec un plancher `+1s` pour garantir une progression visible même sur de petites valeurs. Un aperçu avant/après par bloc est affiché avant confirmation ; à la confirmation, les blocs du template sont **modifiés en place** (pas de clonage) — l'historique n'est pas affecté car `session_block_results` snapshotte déjà les valeurs au moment de chaque exécution.
- **Sport Callisthénie + bibliothèque d'exercices avec GIFs** : recherche faite sur les APIs gratuites d'exercices — aucune ne combine français + GIFs. Choix : curer à la main ~67 mouvements de callisthénie (`src/lib/exercises/calisthenicsLibrary.ts`) avec un nom français, en pointant vers les GIFs réels d'[ExerciseGymGifsDB](https://github.com/JahelCuadrado/ExerciseGymGifsDB) via le CDN jsDelivr, figé sur la version `@v1.1.0` pour rester stable. Nouveau composant `src/components/exercises/ExercisePickerModal.tsx` (recherche + filtre par groupe musculaire), accessible depuis `BlockEditor.tsx` via "Choisir un mouvement (Callisthénie)" — remplit `exercise_name` et `exercise_slug` du bloc. Le GIF s'affiche pendant l'édition (`BlockEditor`) et pendant l'exécution (`PhaseDisplay.tsx`, phases "préparation" et "travail" uniquement, pas pendant les repos). Sport "Callisthénie" ajouté au seed global.
- **Migration DB** : `alter table template_blocks add column if not exists exercise_slug text;` exécutée sur la vraie base via un script Node ponctuel (`pg`, hors repo, mot de passe redonné par l'utilisateur puis le script supprimé) ; sport "Callisthénie" inséré. Ajoutée à `supabase/schema.sql` (§7 du schéma) pour trace.
- `npm run build` et `eslint` passent sans erreur (3 warnings `no-img-element` attendus — les GIFs viennent d'un CDN externe, `next/image` n'apporte rien pour des GIFs animés).
- Redéployé en production, smoke-testé.
- L'utilisateur a créé un repo GitHub privé `matheo631/SportApp` (vide pour l'instant) — connexion Git/Vercel toujours pas faite, reste un point ouvert (voir §10).

### 2026-08-16
- **Panne temporaire de l'intégration Vercel** : `deploy_to_vercel` a échoué avec une erreur 403 et `list_projects` ne voyait plus `sportapp` du tout, alors que le site en prod répondait toujours normalement (rien n'avait été supprimé). Cause : l'autorisation de l'intégration Claude↔Vercel côté claude.ai avait besoin d'être reconnectée (Settings → Connectors) — une fois fait, l'accès et le déploiement sont repassés au vert.
- **Code poussé sur GitHub** : commit unique avec tout le code (y compris `AGENTS.md`/`CLAUDE.md`/`supabase/schema.sql`, les `.env*` restant volontairement ignorés) poussé sur `matheo631/SportApp` (branche `main`, remote `origin` ajouté en HTTPS). La connexion Git↔Vercel elle-même (Project Settings → Git → Connect) reste à faire par l'utilisateur — aucun outil MCP ne permet de le faire à la place de l'utilisateur pour l'instant, ni de poser les variables d'environnement Vercel nécessaires en mode build Git (`NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY`, jusque-là embarquées via l'upload direct de `.env.production`).
- **Bouton bibliothèque conditionné au sport** : `TemplateForm.tsx` dérive `isCalisthenics` à partir du sport sélectionné et le passe à `BlockEditor` (prop `showLibraryPicker`) — le bouton "Choisir un mouvement (Callisthénie)" ne s'affiche plus que si le sport de la séance est "Callisthénie". Un bloc déjà associé à un mouvement (sport changé après coup) garde sa donnée et sa vignette, seul le bouton pour en choisir un nouveau se cache.
- **GIFs agrandis** : vignettes du picker (`ExercisePickerModal.tsx`) passées de 56px à 96px, vignette de confirmation dans `BlockEditor.tsx` de 44px à 64px.
- **Mode "Temps" vs "Répétitions"** : nouvelle colonne `work_mode` (`'duration' | 'reps'`) + `work_reps` sur `template_blocks` **et** `session_block_results` (pour un historique correct). Dans `BlockEditor.tsx`, un petit toggle bascule le champ "Travail" entre secondes et répétitions. Côté exécution, plutôt que d'ajouter une machine à états au `TimerEngine`, on réutilise le mécanisme `skip()` existant : `buildTimeline.ts` marque les phases `work` d'un bloc reps avec `mode: "reps"` (durée estimée à 3s/répétition, uniquement pour les totaux/barre de progression) et `TimerEngine.tick()` sort de la boucle sans jamais évaluer l'expiration pour ces phases — elles n'avancent donc que via le bouton "Passer", relabellisé "Terminé ✓" dans `RunScreen.tsx` pour ces phases. `PhaseDisplay.tsx` affiche "X RÉPÉTITIONS" à la place du décompte MM:SS (le GIF reste affiché). `computeProgression.ts`/`ProgressionSuggestion.tsx` augmentent désormais le bon champ (reps ou secondes) selon le mode du bloc. Pages détail template et historique adaptées pour afficher "X répétitions" plutôt que "Xs travail" le cas échéant.
- **Page Paramètres** (`/settings`, bouton depuis le dashboard, pas un 5ᵉ onglet — même choix que `/stats`) : composant `InstallPwaCard.tsx` qui détecte si l'app tourne déjà en standalone, sinon affiche soit les étapes iOS ("Partager → Sur l'écran d'accueil"), soit un vrai bouton "Installer" si `beforeinstallprompt` est disponible (Android/Chrome), soit un message générique. Détection faite en lazy initializer de `useState` (pas dans un `useEffect`) pour éviter un nouveau piège de lint déjà rencontré (`react-hooks/set-state-in-effect`, même famille que `react-hooks/refs`) — seul l'abonnement à `beforeinstallprompt` reste dans un effet.
- Migration DB (`work_mode`, `work_reps` sur les deux tables) exécutée via script Node ponctuel, script supprimé après coup. `npm run build` et `eslint` passent sans erreur (warnings `no-img-element` inchangés, attendus).
- Redéployé en production, smoke-testé.

### 2026-08-16 (suite)
- **Bug corrigé — la fenêtre "Choisir un mouvement" n'apparaissait pas** : la vraie cause n'était pas un souci de CSS `fixed` classique, mais `SwipeNavigation.tsx` qui applique un `style={{ transform: ... }}` en permanence sur son wrapper (même à `translateX(0px)` au repos). Par spec CSS, tout ancêtre avec un `transform` devient le "containing block" de ses descendants en `position: fixed` — donc `ExercisePickerModal` (qui utilise `fixed inset-0` pour se plaquer à l'écran) se positionnait relativement à cette boîte transformée (haute comme le contenu de la page) au lieu du vrai viewport, et se retrouvait hors champ, obligeant à scroller pour la voir. Fix : le modal est maintenant rendu via `createPortal(..., document.body)`, ce qui l'échappe complètement de l'arbre DOM transformé — solution robuste qui protégera aussi toute future modale du même piège.
- **Débordements responsive corrigés** : le texte "X RÉPÉTITIONS" sur `PhaseDisplay.tsx` (nouveau avec le mode reps) débordait horizontalement sur petit écran en restant sur une seule ligne — passé sur deux lignes (chiffre géant + "RÉPÉTITIONS" en dessous, plus petit). Le toggle Temps/Reps de `BlockEditor.tsx` était sur la même ligne que son label en `justify-between`, ce qui ne rentrait pas dans une cellule de grille à 2 colonnes sur téléphone étroit — passé en pleine largeur sous le label.
- **Explications de mouvement (howTo)** : vérification faite sur le vrai champ `instructions` du dataset ExerciseGymGifsDB — c'est un texte générique quasi identique sur tous les exercices ("Adopt the starting position...", en anglais), inutilisable tel quel pour répondre à "comment je me mets pour faire une planche penchée ?". Écrit à la main un champ `howTo` (une explication concrète de la position de départ + l'exécution, en français) pour chaque entrée de `calisthenicsLibrary.ts` (~69 mouvements). Affiché à trois endroits : sous l'exercice choisi dans `BlockEditor.tsx` (au moment de configurer la séance), dans la liste du picker `ExercisePickerModal.tsx` (pour choisir en connaissance de cause), et dans `PhaseDisplay.tsx` pendant l'exécution (uniquement à la préparation et au 1er round de chaque bloc, pas répété à chaque round pour ne pas encombrer l'écran).
- `npm run build` et `eslint` passent sans erreur (mêmes warnings `no-img-element` attendus).
- **Changement de méthode de déploiement** : l'outil MCP `deploy_to_vercel` demande de coller le contenu de chaque fichier dans l'appel — au-delà d'une certaine taille de projet (~40 fichiers), les appels se sont mis à sortir tronqués (fichiers manquants) sans message d'erreur, provoquant plusieurs déploiements ratés d'affilée (tous inoffensifs : ils échouaient à la compilation *avant* de toucher l'alias de prod, donc le site n'a jamais été impacté). Remplacé par la vraie CLI Vercel (`npx vercel`), qui lit les fichiers directement sur le disque : connexion via `vercel whoami` (device flow, déjà autorisé sur ce compte), projet relié manuellement en écrivant `.vercel/project.json` (`projectId`/`orgId` déjà connus), puis `vercel deploy --prod --yes` à chaque changement. Beaucoup plus fiable pour un projet de cette taille, et incidemment plus proche d'un vrai flux Git.
  - Piège rencontré au passage : la CLI respecte `.gitignore` pour décider quoi uploader — comme `.env*` y est exclu (volontairement, voir §5), les variables `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` n'étaient plus embarquées au build (contrairement à l'ancienne méthode qui les envoyait explicitement), causant des 500 sur toutes les pages. Corrigé en les déclarant comme vraies variables d'environnement Vercel (`vercel env add ... production`) — ce qui a aussi de facto réglé le point resté ouvert sur les variables nécessaires pour une future connexion Git↔Vercel (voir §10).
- Redéployé en production (nouvelle méthode CLI), smoke-testé (`/` → 307, `/login` → 200, `/settings` → 307).

### 2026-08-16 (suite 2)
- Retour utilisateur : le texte des explications de mouvement était tronqué sur 2 lignes dans le picker (`line-clamp-2`) — supprimé, le texte s'affiche maintenant en entier (la carte s'agrandit simplement).
- **Courbe de stats par sport** (`/stats`) : nouveau graphe en courbes, une ligne par sport, minutes/jour, sous le graphe en barres existant (qui reste inchangé). Sélecteur de période (7 / 30 / 90 jours, défaut 7) en liens `?range=` — page reste un Server Component, pas de fetch client. Fait avec la skill `dataviz` :
  - Palette catégorielle validée avec `scripts/validate_palette.js` contre la vraie couleur de fond des `Card` de l'app (`#15151b`, pas le défaut de la skill) — 7 couleurs fixes (bleu/orange/aqua/jaune/magenta/vert/violet), toutes les vérifications passent (contraste, séparation CVD, plancher vision normale).
  - Couleur assignée par sport de façon **stable** (tri alphabétique, jamais par activité) pour qu'un sport garde toujours la même couleur quel que soit le filtre de période choisi — voir `assignSportColors()` dans `src/lib/stats/computeSportSeries.ts`. Au-delà de 7 sports actifs sur la période (ou séance sans sport assigné), tout est regroupé dans "Autres sports" (gris neutre, pas une vraie couleur d'identité).
  - `src/components/stats/SportLineChart.tsx` : SVG fait main (cohérent avec `WeekBarChart.tsx`, pas de librairie de graphes), lignes 2px, points de fin avec anneau de séparation (cercle surface + cercle couleur), crosshair + tooltip au survol (une ligne par sport), légende toujours affichée (≥2 séries), bouton "Voir en tableau" qui révèle la même donnée en `<table>` pour l'accessibilité.
- `npm run build` et `eslint` passent sans erreur.
- Redéployé en production (CLI), smoke-testé.

### 2026-08-16 (suite 3)
- L'utilisateur a envoyé sa page profil Strava en inspiration pour `/stats`. Beaucoup d'éléments Strava ne s'appliquent pas ici (GPS, cartes, clubs, kudos, KOM) — après question de clarification, trois éléments retenus, **sans changement de design général** (même thème sport-tech, mêmes composants `Card`/label/valeur déjà en place) :
  - **Grille d'activité** (`src/components/stats/ActivityGrid.tsx` + `computeActivityGrid.ts`) : mini grille façon "contribution graph", 12 semaines × 7 jours (Lundi→Dimanche), une case par jour. Couleur = rampe séquentielle à une seule teinte (vert de l'app) par paliers d'opacité selon les minutes du jour (0 / 30% / 60% / 100%) — pas une palette à valider, juste une rampe monotone. `title` natif par case pour la date + minutes au survol (pas de tooltip custom ici, contrairement au graphe par sport).
  - **Panneau "Mes statistiques"** (`computeAllTimeStats.ts`) : totaux et moyennes sur les 8 dernières semaines, "meilleurs efforts" adaptés à l'app (séance la plus longue, le plus de rounds enchaînés sur une séance, sport le plus pratiqué), et **séries de jours consécutifs** (actuelle + record) — ferme le point "streaks" qui était en idée reportée depuis le début du projet. Basé sur une requête "quasi all-time" (bornée à 3 ans en arrière, sessions + `session_block_results` imbriqués, même pattern `select("*, session_block_results(*)")` déjà utilisé ailleurs) — calcul fait côté TS, pas de SQL d'agrégation.
  - **Flux enrichi** : nouveau composant partagé `src/components/history/SessionFeedCard.tsx` (+ `toSessionFeedItem()` pour normaliser la requête Supabase imbriquée `sports(name)` + `session_block_results(...)`), qui remplace le rendu de carte dupliqué dans `dashboard/page.tsx` (3 dernières séances) et `history/page.tsx` (liste complète) — affiche maintenant le sport et un résumé "X/Y rounds" directement dans la carte, sans avoir à cliquer.
- `npm run build` et `eslint` passent sans erreur.
- Redéployé en production (CLI), smoke-testé.

### 2026-08-17
- Retour utilisateur : sur le graphe en barres des minutes/jour (`/stats`), l'échelle des minutes n'était pas visible (seulement un `title` natif, sans effet au toucher sur téléphone) — corrigé en affichant la valeur en minutes en permanence au-dessus de chaque barre (`WeekBarChart.tsx`).
- **Course à pied géolocalisée** (`/run-gps`), après trois questions de clarification avec l'utilisateur (type de séance séparé plutôt qu'intégré au système blocs/rounds ; niveau de détail complet avec splits + dénivelé ; OpenStreetMap + Leaflet plutôt que Mapbox/Google) :
  - Nouvelle table `run_sessions` (RLS + index identiques au pattern de `workout_sessions`), migrée sur la vraie base via script Node ponctuel (mot de passe redonné par l'utilisateur, script supprimé après coup), tracée dans `supabase/schema.sql` (§9 du schéma).
  - Première dépendance UI externe du projet : `leaflet` + `react-leaflet` (+ `@types/leaflet` en dev). Détail technique et limites assumées (altitude GPS peu fiable, pas de tracking en tâche de fond iOS, pas encore intégré à `/stats`) documentés en §4.
  - Écran d'enregistrement (`/run-gps/new`, `RunTracker.tsx`) : `navigator.geolocation.watchPosition` avec filtrage des points à moins de 3m (bruit GPS), distance/allure/durée calculées en direct, carte qui se recentre automatiquement sur la position, Wake Lock pendant l'enregistrement (même pattern que le timer), messages d'erreur clairs si la permission de géolocalisation est refusée ou indisponible.
  - Page détail (`/run-gps/[runId]`) : carte statique du tracé complet (marqueurs départ/arrivée), tuiles stats, tableau des splits par km, profil de dénivelé en SVG fait main (`ElevationChart.tsx`, même style que les graphes existants — mais un seul chiffre par point donc pas de palette catégorielle à valider ; message explicite si le dénivelé n'est pas exploitable plutôt qu'un graphe vide).
  - Page liste (`/run-gps`) avec `RunFeedCard.tsx` (même pattern visuel que `SessionFeedCard.tsx`), et bouton d'entrée "Course à pied (GPS)" sur le dashboard (pas un 5ᵉ onglet du bottom nav, même choix que `/stats`/`/settings`).
- `npm run build` et `eslint` passent sans erreur (mêmes warnings `no-img-element` préexistants, sans rapport).
- Redéployé en production (CLI), smoke-testé.

### 2026-08-17 (suite)
- Retour utilisateur : le sport "Course à pied" existait déjà dans le sélecteur de `/templates/new` mais menait au flux normal (blocs/rounds), qui ne s'applique pas à une course. **Redirection automatique** : dans `TemplateForm.tsx`, sélectionner "Course à pied" dans le champ Sport (uniquement en création, pas en édition d'une séance existante) redirige immédiatement vers `/run-gps/new` au lieu de continuer le formulaire de séance classique.
- `npm run build` et `eslint` passent sans erreur.
- Redéployé en production (CLI), smoke-testé.

### 2026-08-17 (suite 2)
- Retour utilisateur : bouton "Course à pied (GPS)" retiré du dashboard, devenu redondant maintenant que sélectionner ce sport dans `/templates/new` redirige déjà vers `/run-gps/new` (voir suite ci-dessus).
- Question utilisateur sur l'écran éteint pendant une course : réponse donnée sans changement de code, voir §4 — limite fondamentale de web/PWA sur iOS Safari (et peu fiable aussi sur Android), pas quelque chose de contournable par cette app.

### 2026-08-17 (suite 3)
- **Changer le mot de passe** : nouvelle carte `ChangePasswordCard.tsx` sur `/settings` (nouveau mot de passe + confirmation, `supabase.auth.updateUser({ password })` — fonctionne directement pour un utilisateur déjà connecté, pas besoin de redemander l'ancien mot de passe). Mêmes composants `FieldGroup`/`Input`/`Label`/`Button` que `AuthForm.tsx`, même pattern de traduction des messages d'erreur Supabase en français.
- `npm run build` et `eslint` passent sans erreur.
- Redéployé en production (CLI), smoke-testé.

### 2026-08-17 (suite 4)
- Retour utilisateur (capture d'écran) : ajout d'une icône Paramètres (engrenage, SVG inline) à côté de "Salut, …" sur le dashboard — bouton `Button variant="secondary" size="icon"` dans un `Link` vers `/settings`. Le bouton texte "Paramètres" de la rangée d'actions en dessous est retiré (devenu redondant, l'icône est maintenant le point d'accès).
- `npm run build` et `eslint` passent sans erreur.
- Redéployé en production (CLI), smoke-testé.

### 2026-08-17 (suite 5)
- **Code poussé sur GitHub** : tout le travail de la session (mode Temps/Répétitions, stats enrichies, course GPS, changement de mot de passe, icône Paramètres…) n'existait jusque-là que déployé via la CLI, jamais commité — rattrapé en un commit unique poussé sur `matheo631/SportApp` (branche `main`).
- **Connexion Git ↔ Vercel faite** : `npx vercel git connect` (CLI) a relié le projet Vercel `sportapp` au repo GitHub `matheo631/SportApp` — point resté ouvert depuis le tout début du projet (voir §7 2026-08-03 suite 3 et 2026-08-16). Conséquence : chaque `git push` sur `main` déclenche désormais un déploiement de production automatique côté Vercel (plus besoin de relancer `vercel deploy --prod --yes` à la main), et chaque PR obtient un déploiement de preview. Les variables d'environnement nécessaires (`NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY`) étaient déjà déclarées comme vraies variables Vercel depuis le 2026-08-16, donc rien à refaire de ce côté. Testé en vrai : un push a bien déclenché un déploiement de prod automatique, aliasé sur `sportapp-seven.vercel.app` sans intervention manuelle.
- **Retours utilisateur sur la checklist** : parcours complet (inscription → séance → historique) confirmé OK ; plein écran iOS testé et validé. Reste seulement la course GPS à tester en extérieur (§6).

### 2026-08-17 (suite 6)
- **Séances d'exemple pour un nouveau compte** : demande utilisateur — arriver sur l'app en tant que nouvel utilisateur et tomber sur un dashboard vide n'invite pas à essayer. Nouveau `src/lib/templates/defaultTemplates.ts` (2 blueprints : "Corde à sauter — Tabata débutant" en 8×20s/10s, et "Callisthénie — Circuit débutant" en 3 blocs reps — pompes genoux, fentes avant, crunchs, tous avec un `exercise_slug` de la bibliothèque existante donc avec GIF) + `seedDefaultTemplates.ts` qui les insère pour un `userId` donné. Câblé dans `dashboard/page.tsx` : si l'utilisateur connecté n'a **aucune** séance au chargement, les deux exemples sont créés puis la liste est rechargée avant l'affichage.
- `npm run build` et `eslint` passent sans erreur.
- Redéployé automatiquement (push → Vercel, voir suite 5), smoke-testé.

### 2026-08-17 (suite 7)
- **Bug corrigé — séances d'exemple créées en double** (capture d'écran utilisateur, 4 séances au lieu de 2) : la condition "si aucune séance, seeder" dans `dashboard/page.tsx` n'était pas atomique — deux requêtes concurrentes vers `/dashboard` juste après l'inscription (probablement `router.push()` + `router.refresh()` dans `AuthForm.tsx` déclenchant deux rendus serveur en parallèle) voyaient toutes les deux "0 séance" avant qu'aucune n'ait fini d'insérer, et créaient donc chacune leur copie des 2 exemples.
  - **Fix** : nouvelle table `user_onboarding` (`user_id` en clé primaire), migrée sur la vraie base. `seedDefaultTemplates.ts` tente d'abord d'insérer une ligne dans cette table ; si l'insert échoue (conflit de clé primaire — l'autre requête concurrente ou un appel précédent l'a déjà fait), il s'arrête sans rien créer. La contrainte d'unicité au niveau Postgres rend l'opération réellement atomique, contrairement à un simple test "if templates.length === 0" côté application. Conséquence de bord (assumée, plus correcte que le comportement précédent) : si un utilisateur supprime ensuite toutes ses séances y compris les exemples, elles ne reviennent plus — l'onboarding n'est fait qu'une seule fois par compte, pas "tant qu'il n'y a aucune séance".
  - **Nettoyage des données existantes** : script Node ponctuel (mot de passe redonné par l'utilisateur, script supprimé après coup) qui supprime les doublons déjà créés (garde la copie la plus ancienne de chaque exemple par utilisateur) et backfille `user_onboarding` pour tout compte ayant déjà au moins une séance (pour qu'un compte existant ne se fasse jamais seeder après coup).
- `npm run build` et `eslint` passent sans erreur.
- Redéployé automatiquement (push → Vercel), smoke-testé.

### 2026-08-17 (suite 8)
- **Bibliothèque d'exercices étendue à tout le dataset ExerciseGymGifsDB** (demande utilisateur : "on les importe tous"). Deux décisions prises avec l'utilisateur (AskUserQuestion) avant implémentation :
  - **Qualité vs volume** : import complet (1323 mouvements, tout matériel confondu — poids du corps 458, haltères 287, poulie 156, barre 148, machine à levier 78, élastique 62, Smith 48, kettlebell 41, barre EZ 23, traîneau 12, machine guidée 7, autre 3) plutôt qu'un sous-ensemble hand-picked plus restreint. Les 69 mouvements callisthénie déjà curés à la main gardent leur texte détaillé ; les ~1250 autres reçoivent une explication générée (correcte mais générique — voir plus bas), assumé et documenté plutôt que caché.
  - **Sports concernés** : le picker "Choisir un mouvement" (déjà limité à Callisthénie) est maintenant aussi activé pour le sport **Renforcement musculaire**, sinon les mouvements à matériel n'auraient nulle part où être utilisés.
  - **Génération des données** : `scripts/generate-exercise-library.mjs` (nouveau, gardé dans le repo pour pouvoir régénérer si le dataset source évolue) télécharge `api/en/exercises.json` depuis ExerciseGymGifsDB (1323 entrées, champs `name`/`muscle`/`equipment`/`category`/`instructions` structurés) et produit `src/lib/exercises/exerciseLibrary.ts` :
    - **howTo** : le champ `instructions` de la source s'est révélé être un système de templates fermé — seulement **20 variantes distinctes** sur les 1323 exercices (vérifié en extrayant les combinaisons uniques catégorie/matériel/première-phrase), avec substitution du nom du muscle sur une phrase fixe (`"Pre-engage the {muscle} before..."`). Ça a permis une traduction française fidèle et propre (par catégorie strength/stretching/plyometrics/cardio × 12 ouvertures par matériel × 19 noms de muscle), pas une génération approximative.
    - **nameFr** : traduction par dictionnaire (~250 mots/phrases anglais→français les plus fréquents, couvrant ~96% des tokens des 1323 noms) + composition algorithmique (mouvement de base détecté en dernier position + parties du corps rattachées à la tête du nom + modificateurs de posture/prise entre parenthèses, dans le même esprit que les entrées déjà écrites à la main comme "Pompes prise serrée (genoux)"). Une **quarantaine de cas connus** (presse à cuisses, hip thrust, soulevé de terre roumain/sumo, etc.) sont corrigés à la main dans `PHRASE_OVERRIDES` car la composition littérale aurait été fausse ou maladroite. **Limite assumée** : ce n'est pas une traduction individuelle des 1323 noms — un mot rare hors dictionnaire est silencieusement omis plutôt que de casser le rendu ; qualité vérifiée par échantillonnage (pas un audit exhaustif des 1323 entrées).
    - Les howTo/nameFr écrits à la main sont préservés automatiquement à chaque régénération via un nouveau fichier séparé `src/lib/exercises/handWrittenExercises.ts` (source de vérité, 69 entrées, à éditer directement si besoin — distinct du fichier généré) et retrouvés par correspondance de `slug`.
  - **Filtre par matériel possédé** : nouveau champ `equipment` sur `LibraryExercise` (12 valeurs). Nouvelle table `user_equipment_settings` (une ligne par utilisateur, `owned_equipment text[]`) + carte `EquipmentCard.tsx` sur `/settings` (chips à cocher, un par type de matériel hors poids du corps). `ExercisePickerModal.tsx` ne propose que les mouvements au poids du corps + ceux du matériel coché ; un message discret invite à configurer son matériel si la liste est vide de ce côté.
  - Renommage : `calisthenicsLibrary.ts` → `exerciseLibrary.ts`, `CALISTHENICS_LIBRARY` → `EXERCISE_LIBRARY`, tous les imports mis à jour (`BlockEditor.tsx`, `PhaseDisplay.tsx`, `ExercisePickerModal.tsx`).
  - **Limite connue non résolue** : `exerciseLibrary.ts` généré fait ~720 Ko de source (1323 entrées avec texte + URLs) — chargé uniquement sur les pages qui utilisent le picker/les GIFs (création/édition de séance, écran d'exécution), pas sur le reste de l'app, mais reste un fichier de données conséquent embarqué au bundle client plutôt qu'en base. Optimisation possible plus tard (découpage par matériel, passage en table Postgres) si ça devient un problème réel — pas fait maintenant, gardé simple.
- Migration DB (`user_equipment_settings`) exécutée via script Node ponctuel (mot de passe redonné par l'utilisateur, script supprimé après coup).
- `npm run build` et `eslint` passent sans erreur.
- Redéployé automatiquement (push → Vercel), smoke-testé.

### 2026-08-17 (suite 9)
- Retour utilisateur (captures d'écran) : dans `ExercisePickerModal.tsx`, la liste des résultats ne s'affichait que sur ~1,5 mouvement à la fois avant de devoir défiler, alors que la modale occupe une bonne partie de l'écran. Cause : le bloc résultats (`overflow-y-auto`) n'avait ni `flex-1` ni `min-h-0` — sans `min-h-0`, un enfant flex ne peut pas rétrécir sous la hauteur de son contenu naturel (piège classique CSS flexbox), donc il ne profitait jamais de l'espace réellement disponible sous le titre/la recherche/les filtres.
  - **Fix** : la modale a maintenant une hauteur fixe (`h-[88vh]` mobile / `h-[80vh]` desktop, au lieu d'un simple `max-h` qui ne garantit rien à lui seul) ; le bloc titre+recherche+filtres reste fixe en haut, le bloc résultats prend `flex-1 min-h-0 overflow-y-auto` pour occuper tout le reste et défiler correctement dedans.
  - Gains de place additionnels pendant le passage : les chips de groupe musculaire passent d'un empilement sur 2-3 lignes (`flex-wrap`) à une seule ligne défilante horizontalement (`overflow-x-auto`) ; les vignettes GIF des résultats réduites de 96px à 64px ; le message d'incitation à configurer son matériel raccourci à une ligne. Le texte d'explication (`howTo`) de chaque mouvement reste affiché en entier, sans troncature — reste cohérent avec la demande explicite du 2026-08-16 (suite 2) de ne plus jamais couper ce texte.
- `npm run build` et `eslint` passent sans erreur.
- Redéployé automatiquement (push → Vercel), smoke-testé.

## 8. Idées reportées / V2+

- PWA installable (ajout à l'écran d'accueil) — fait, voir §7 (2026-08-03 suite 3).
- Statistiques hebdomadaires / mensuelles, streaks — fait, voir §7 (2026-08-16 suite 3).
- Bouton "Relancer la dernière séance" sur le dashboard.
- Types de séance additionnels (EMOM, AMRAP).
- Export CSV de l'historique.
- Drag-and-drop pour réordonner les blocs (V1 utilise de simples boutons haut/bas).
- Étendre la bibliothèque d'exercices à d'autres sports (musculation avec matériel, étirements) au-delà des ~67 mouvements de callisthénie actuels. — fait, voir §7 (2026-08-17 suite 8, import complet du dataset + filtre par matériel).
- Intégrer les sorties `run_sessions` aux agrégats de `/stats` (grille d'activité, courbe par sport, records/streaks) — scopé en dehors du lot 2026-08-17 pour garder le changement raisonnable, voir §4/§7.

## 9. Lancer en local

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs Supabase
npm run dev
```

## 10. Déploiement

**Fait** : projet Supabase créé + schéma exécuté, app déployée en production sur Vercel.

- **URL de prod** : https://sportapp-seven.vercel.app
- Projet Supabase : "SportApp", org `matheo631's Org`, région `eu-west-1`.
- Projet Vercel : `sportapp`, équipe `matheoblachier-7934's projects`.
- **Repo Git connecté depuis le 2026-08-17** (`npx vercel git connect`) : `main` sur `matheo631/SportApp` ↔ projet Vercel `sportapp`. Chaque `git push origin main` déclenche désormais un déploiement de production automatique (plus besoin de relancer `vercel deploy --prod --yes` à la main, même si ça reste possible en secours). Le projet reste aussi lié via `.vercel/project.json` (valeurs `projectId`/`orgId` commitées, pas un secret).
- Variables d'environnement (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) déclarées comme vraies variables d'environnement Vercel (Project Settings → Environment Variables, ou `vercel env add`), pas juste via un fichier `.env.production` local (qui est gitignoré et donc pas fiable pour le déploiement).

**Reste à faire (utilisateur)** :
1. Vérifier dans Supabase → Authentication → Settings le réglage "Confirm email" (désactivé = plus simple pour un usage perso ; activé = il faut cliquer le lien reçu par email après inscription).
2. Si "Confirm email" reste activé ou si un jour un flux par lien (reset password, magic link) est utilisé : ajouter l'URL de prod dans Supabase → Authentication → URL Configuration → Redirect URLs.
3. Tester le vrai parcours sur l'URL de prod : inscription, création d'une séance, exécution avec le minuteur (son + wake lock), historique.
