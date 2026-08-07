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
- `template_blocks` — les blocs ordonnés d'un template (exercice, rounds, travail, repos entre rounds, repos après le bloc). Table relationnelle avec `position`, pas de JSONB, pour permettre des contraintes et des agrégations SQL futures. Colonne `exercise_slug` (nullable, depuis le 2026-08-07) : référence optionnelle vers `src/lib/exercises/calisthenicsLibrary.ts` pour afficher un GIF de démonstration.
- `workout_sessions` — historique, une ligne par exécution d'un template (statut, durées).
- `session_block_results` — détail par bloc pour une session donnée, en copie figée (snapshot) des valeurs du bloc au moment de l'exécution, indépendant du template (qui peut être modifié/supprimé après coup). C'est cette table qui alimentera la V2.

Toutes les tables ont une Row Level Security activée : chaque utilisateur ne voit/modifie que ses propres données.

## 4. Notes d'architecture

- **Next.js 16** : le projet scaffoldé utilise Next.js 16, qui a des changements cassants par rapport à ce que tu connais peut-être (voir `AGENTS.md` à la racine, lu automatiquement en début de session). Le plus important pour ce repo : `middleware.ts` est renommé `proxy.ts` (export `proxy()` au lieu de `middleware()`), et `cookies()`/`headers()`/`params`/`searchParams` sont désormais **toujours asynchrones** (`await` obligatoire, plus de mode sync). Tailwind v4 est utilisé en mode "CSS-first" (pas de `tailwind.config.ts`, tout se configure dans `src/app/globals.css` via `@theme inline`).
- Moteur de timer dans `src/lib/timer/engine.ts` : logique pure TypeScript, sans React, pilotée par timestamps (jamais de décompte `setInterval` naïf). `buildTimeline.ts` transforme les blocs d'un template en une liste plate de "phases" (travail / repos entre rounds / repos après bloc) parcourue par le moteur. Le hook `src/hooks/useTimerEngine.ts` pilote la boucle de tick (250ms), la resynchronisation sur `visibilitychange`, et le Screen Wake Lock.
- Sons dans `src/lib/audio/cues.ts` : 4 tonalités distinctes générées via Web Audio (oscillateurs, aucun fichier audio), déclenchées à partir du même tick que l'affichage du timer. Préférence son on/off lue via `useSyncExternalStore` (`src/hooks/useAudioPreference.ts`) pour éviter les soucis d'hydratation avec `localStorage`.
- Auth via `@supabase/ssr` : `src/lib/supabase/client.ts` (navigateur), `src/lib/supabase/server.ts` (Server Components, `cookies()` async), `src/lib/supabase/proxy.ts` + `src/proxy.ts` (rafraîchissement de session + redirections à chaque requête). Garde-fou supplémentaire dans `src/app/(app)/layout.tsx`.
- CRUD Templates : `src/components/templates/TemplateForm.tsx` — à l'enregistrement, les blocs existants sont supprimés puis réinsérés avec leur `position` (pas de diff, plus simple et suffisant à cette échelle).
- Persistance de séance : `src/lib/sessions/persistSession.ts`, appelé depuis `RunScreen` à la complétion ou à l'abandon ; calcule `rounds_completed` par bloc à partir de l'index de phase atteint dans la timeline.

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
- [ ] Connexion à un repo GitHub pour déploiements automatiques — l'utilisateur a créé `matheo631/SportApp` (vide), reste à pousser le code et connecter au projet Vercel
- [ ] Test de bout en bout sur un vrai compte (inscription → création séance → exécution → historique) — à faire par l'utilisateur
- [ ] **Plein écran iOS non confirmé fonctionnel par l'utilisateur** — à vérifier qu'il utilise bien "Ajouter à l'écran d'accueil" et relance depuis cette icône, pas le lien direct dans Safari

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

## 8. Idées reportées / V2+

- PWA installable (ajout à l'écran d'accueil) — fait, voir §7 (2026-08-03 suite 3).
- Statistiques hebdomadaires / mensuelles, streaks — les compteurs sont faits (§7, page Stats) ; les *streaks* (séries de jours consécutifs) restent à faire.
- Bouton "Relancer la dernière séance" sur le dashboard.
- Types de séance additionnels (EMOM, AMRAP).
- Export CSV de l'historique.
- Drag-and-drop pour réordonner les blocs (V1 utilise de simples boutons haut/bas).
- Étendre la bibliothèque d'exercices à d'autres sports (musculation avec matériel, étirements) au-delà des ~67 mouvements de callisthénie actuels.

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
- Déploiement fait par **upload direct de fichiers** (outil `deploy_to_vercel`, accès déjà connecté), **pas via un repo Git**. Conséquence importante : modifier le code ici ne redéploie rien automatiquement. Pour publier un changement, il faut soit relancer un déploiement du même type avec les fichiers à jour, soit connecter un vrai repo GitHub au projet Vercel (dashboard Vercel → Settings → Git) pour avoir des déploiements automatiques + preview par PR — recommandé si le projet devient actif au-delà de cette session.
- `package-lock.json` et l'ancien dossier `public/` (icônes de démo inutilisées) ont été volontairement exclus de l'upload pour rester léger ; aucun impact sur le fonctionnement.

**Reste à faire (utilisateur)** :
1. Vérifier dans Supabase → Authentication → Settings le réglage "Confirm email" (désactivé = plus simple pour un usage perso ; activé = il faut cliquer le lien reçu par email après inscription).
2. Si "Confirm email" reste activé ou si un jour un flux par lien (reset password, magic link) est utilisé : ajouter l'URL de prod dans Supabase → Authentication → URL Configuration → Redirect URLs.
3. Tester le vrai parcours sur l'URL de prod : inscription, création d'une séance, exécution avec le minuteur (son + wake lock), historique.
4. Optionnel : initialiser un repo Git distant (GitHub) et le connecter au projet Vercel pour des déploiements automatiques futurs.
