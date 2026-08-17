export interface LibraryExercise {
  slug: string;
  nameFr: string;
  muscleGroup: string;
  gifUrl: string;
  // Explication courte de la position de départ et de l'exécution, écrite à
  // la main — le champ "instructions" de la source (ExerciseGymGifsDB) est
  // un texte générique identique sur presque tous les exercices, inutilisable
  // tel quel (voir README §7, 2026-08-16 suite).
  howTo: string;
}

const GIF_BASE =
  "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0";

function gif(bodyPart: string, slug: string): string {
  return `${GIF_BASE}/${bodyPart}/${slug}.gif`;
}

export const CALISTHENICS_LIBRARY: LibraryExercise[] = [
  // Pectoraux
  { slug: "chest-dip", nameFr: "Dips (pectoraux)", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "chest-dip"), howTo: "Bras tendus en appui sur des barres parallèles, corps légèrement penché en avant, descends en pliant les coudes jusqu'à sentir un étirement dans les pectoraux, puis repousse jusqu'à extension complète des bras." },
  { slug: "chest-dip-on-straight-bar", nameFr: "Dips sur barre droite", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "chest-dip-on-straight-bar"), howTo: "Même mouvement que le dip classique mais en appui sur une seule barre droite (mains proches l'une de l'autre) — penche le buste en avant pour cibler les pectoraux plutôt que les triceps." },
  { slug: "clap-push-up", nameFr: "Pompes claquées", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "clap-push-up"), howTo: "Position de pompe classique, pousse explosivement pour décoller les mains du sol, tape des mains en l'air, puis réceptionne en amortissant avec les bras." },
  { slug: "decline-push-up", nameFr: "Pompes déclinées", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "decline-push-up"), howTo: "Pieds surélevés sur un support (banc, chaise), mains au sol un peu plus larges que les épaules, descends la poitrine vers le sol en gardant le corps gainé, puis repousse." },
  { slug: "deep-push-up", nameFr: "Pompes amplitude complète", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "deep-push-up"), howTo: "Pompe classique mais en descendant le plus bas possible (poitrine proche du sol), en gardant les coudes près du corps pour protéger les épaules." },
  { slug: "archer-push-up", nameFr: "Pompes archer", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "archer-push-up"), howTo: "Mains très écartées, descends en pliant un bras tout en gardant l'autre tendu sur le côté (comme un archer qui tire), remonte puis alterne de côté." },
  { slug: "chest-tap-push-up-male", nameFr: "Pompes avec tape poitrine", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "chest-tap-push-up-male"), howTo: "En bas de la pompe, décolle une main pour venir toucher l'épaule ou la poitrine opposée avant de la reposer, puis remonte." },
  { slug: "drop-push-up", nameFr: "Pompes avec chute", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "drop-push-up"), howTo: "Débute plus haut (mains sur un support), laisse tomber le corps en pliant les bras pour absorber la chute, puis repousse comme une pompe classique." },

  // Bras (triceps)
  { slug: "diamond-push-up", nameFr: "Pompes diamant", muscleGroup: "Bras", gifUrl: gif("triceps", "diamond-push-up"), howTo: "Mains jointes sous la poitrine (pouces et index formant un losange), coudes près du corps, descends puis repousse — cible surtout les triceps." },
  { slug: "close-grip-push-up", nameFr: "Pompes prise serrée", muscleGroup: "Bras", gifUrl: gif("triceps", "close-grip-push-up"), howTo: "Mains rapprochées sous les épaules, coudes frôlant les côtes pendant la descente, remonte en extension complète." },
  { slug: "close-grip-push-up-on-knees", nameFr: "Pompes prise serrée (genoux)", muscleGroup: "Bras", gifUrl: gif("triceps", "close-grip-push-up-on-knees"), howTo: "Même mouvement que la pompe prise serrée mais genoux au sol pour réduire la charge — bonne variante pour progresser." },
  { slug: "bench-dip-on-floor", nameFr: "Dips au sol", muscleGroup: "Bras", gifUrl: gif("triceps", "bench-dip-on-floor"), howTo: "Assis au sol, mains posées derrière toi sur un banc, jambes tendues devant, descends les fesses vers le sol en pliant les coudes puis repousse." },
  { slug: "bench-dip-knees-bent", nameFr: "Dips banc, jambes fléchies", muscleGroup: "Bras", gifUrl: gif("triceps", "bench-dip-knees-bent"), howTo: "Même exercice que les dips au sol mais genoux pliés, pieds au sol — variante plus facile." },
  { slug: "body-up", nameFr: "Body-up", muscleGroup: "Bras", gifUrl: gif("triceps", "body-up"), howTo: "Position de pompe, effectue une poussée explosive pour amener les genoux vers la poitrine en l'air (comme un saut groupé), puis reviens en position de pompe." },

  // Dos
  { slug: "pull-up", nameFr: "Tractions prise pronation", muscleGroup: "Dos", gifUrl: gif("lats", "pull-up"), howTo: "Suspendu à la barre, paumes vers l'avant, mains écartées largeur épaules, tire le corps vers le haut jusqu'à ce que le menton dépasse la barre, redescends en contrôlant." },
  { slug: "chin-up", nameFr: "Tractions prise supination", muscleGroup: "Dos", gifUrl: gif("lats", "chin-up"), howTo: "Comme la traction classique mais paumes vers toi — sollicite davantage les biceps." },
  { slug: "wide-grip-pull-up", nameFr: "Tractions prise large", muscleGroup: "Dos", gifUrl: gif("lats", "wide-grip-pull-up"), howTo: "Mains bien plus écartées que la largeur des épaules, tire jusqu'à ce que la barre touche presque la nuque ou le haut de la poitrine — cible davantage le dos en largeur." },
  { slug: "close-grip-chin-up", nameFr: "Tractions prise serrée", muscleGroup: "Dos", gifUrl: gif("lats", "close-grip-chin-up"), howTo: "Mains rapprochées, paumes vers toi, tire le corps vers le haut en gardant les coudes proches du buste." },
  { slug: "pull-up-neutral-grip", nameFr: "Tractions prise neutre", muscleGroup: "Dos", gifUrl: gif("lats", "pull-up-neutral-grip"), howTo: "Mains parallèles (paumes face à face, souvent sur des poignées), tire le corps vers le haut — confortable pour les épaules." },
  { slug: "l-pull-up", nameFr: "Tractions en L", muscleGroup: "Dos", gifUrl: gif("lats", "l-pull-up"), howTo: "Traction classique en maintenant les jambes tendues à l'horizontale (position L) pendant tout le mouvement — exige un gainage abdominal important." },
  { slug: "archer-pull-up", nameFr: "Tractions archer", muscleGroup: "Dos", gifUrl: gif("lats", "archer-pull-up"), howTo: "Mains très écartées, tire en pliant surtout un bras pendant que l'autre reste presque tendu sur le côté, alterne à chaque répétition." },
  { slug: "one-arm-chin-up", nameFr: "Traction à un bras", muscleGroup: "Dos", gifUrl: gif("lats", "one-arm-chin-up"), howTo: "Traction réalisée avec un seul bras, l'autre pouvant s'aider légèrement au poignet — mouvement très avancé, à réserver aux pratiquants confirmés." },
  { slug: "muscle-up", nameFr: "Muscle-up", muscleGroup: "Dos", gifUrl: gif("lats", "muscle-up"), howTo: "Pars d'une traction explosive, puis fais basculer le buste au-dessus de la barre pour enchaîner directement sur une poussée façon dips, jusqu'à bras tendus au-dessus de la barre." },
  { slug: "kipping-muscle-up", nameFr: "Muscle-up kipping", muscleGroup: "Dos", gifUrl: gif("lats", "kipping-muscle-up"), howTo: "Version du muscle-up qui utilise un balancement du corps (kip) pour créer de l'élan avant la traction, facilitant la transition vers la partie dips." },
  { slug: "rear-pull-up", nameFr: "Tractions nuque", muscleGroup: "Dos", gifUrl: gif("lats", "rear-pull-up"), howTo: "Traction où la barre passe derrière la nuque plutôt que devant le menton — à faire avec prudence et une bonne mobilité d'épaule pour éviter les tensions cervicales." },
  { slug: "side-to-side-chin", nameFr: "Tractions latérales", muscleGroup: "Dos", gifUrl: gif("lats", "side-to-side-chin"), howTo: "Suspendu à une barre large, tire le corps vers le haut d'un côté puis de l'autre en te déplaçant latéralement le long de la barre." },
  { slug: "inverted-row", nameFr: "Rowing inversé", muscleGroup: "Dos", gifUrl: gif("upper-back", "inverted-row"), howTo: "Allongé sous une barre basse, corps gainé et tendu, tire la poitrine vers la barre en rapprochant les omoplates, puis redescends en contrôlant." },
  { slug: "inverted-row-bent-knees", nameFr: "Rowing inversé, jambes fléchies", muscleGroup: "Dos", gifUrl: gif("upper-back", "inverted-row-bent-knees"), howTo: "Même mouvement que le rowing inversé mais genoux pliés, pieds au sol — variante plus facile." },
  { slug: "bodyweight-standing-row", nameFr: "Rowing debout au poids du corps", muscleGroup: "Dos", gifUrl: gif("upper-back", "bodyweight-standing-row"), howTo: "Debout, tenant une sangle ou un appui fixe, penche le buste en arrière et tire le corps vers l'appui en serrant les omoplates." },
  { slug: "rope-climb", nameFr: "Grimper de corde", muscleGroup: "Dos", gifUrl: gif("upper-back", "rope-climb"), howTo: "Suspendu à une corde verticale, grimpe en tirant alternativement avec les bras tout en bloquant la corde entre ou sous les pieds pour te reposer entre chaque tirage." },

  // Abdominaux / gainage
  { slug: "front-lever", nameFr: "Front lever", muscleGroup: "Abdominaux", gifUrl: gif("abs", "front-lever"), howTo: "Suspendu à la barre, corps gainé, élève les jambes puis le buste jusqu'à maintenir tout le corps parfaitement horizontal, bras tendus — exercice de gainage très avancé." },
  { slug: "full-planche", nameFr: "Planche complète (Planche)", muscleGroup: "Abdominaux", gifUrl: gif("abs", "full-planche"), howTo: "En appui sur les mains au sol, penche le corps vers l'avant jusqu'à décoller complètement les pieds du sol, corps tendu et parallèle au sol, poids porté uniquement par les bras." },
  { slug: "frog-planche", nameFr: "Planche grenouille", muscleGroup: "Abdominaux", gifUrl: gif("abs", "frog-planche"), howTo: "Variante d'apprentissage de la planche : genoux repliés contre les bras (position \"grenouille\"), penche le poids vers l'avant jusqu'à décoller les pieds du sol." },
  { slug: "lean-planche", nameFr: "Planche penchée", muscleGroup: "Abdominaux", gifUrl: gif("abs", "lean-planche"), howTo: "En appui sur les mains au sol (doigts orientés vers l'avant), penche progressivement le buste vers l'avant en gardant les bras tendus, sans décoller les pieds — étape de préparation avant la planche complète, pour habituer poignets et épaules à porter le poids du corps." },
  { slug: "full-maltese", nameFr: "Maltese complet", muscleGroup: "Abdominaux", gifUrl: gif("abs", "full-maltese"), howTo: "Position de planche extrême avec les bras écartés sur les côtés à l'horizontale (façon croix) au lieu d'être proches du corps — exercice de très haut niveau réservé aux athlètes confirmés." },
  { slug: "flag", nameFr: "Human flag", muscleGroup: "Abdominaux", gifUrl: gif("abs", "flag"), howTo: "Agrippe un poteau vertical à deux mains (une en haut, une en bas), maintiens le corps parfaitement horizontal sur le côté, gainage total du tronc — exercice très avancé." },
  { slug: "l-sit-on-floor", nameFr: "L-sit au sol", muscleGroup: "Abdominaux", gifUrl: gif("abs", "l-sit-on-floor"), howTo: "Assis, mains au sol de chaque côté du bassin, pousse pour décoller tout le corps du sol en gardant les jambes tendues à l'horizontale (position en L)." },
  { slug: "gorilla-chin", nameFr: "Traction gorille", muscleGroup: "Abdominaux", gifUrl: gif("abs", "gorilla-chin"), howTo: "Traction où les mains agrippent une barre épaisse ou deux poignées séparées façon \"gorille\", en tirant le buste vers le haut avec un léger balancement contrôlé." },
  { slug: "crunch-floor", nameFr: "Crunch au sol", muscleGroup: "Abdominaux", gifUrl: gif("abs", "crunch-floor"), howTo: "Allongé sur le dos, genoux pliés, mains derrière la tête ou croisées sur la poitrine, décolle les épaules du sol en contractant les abdominaux, sans tirer sur la nuque." },
  { slug: "curl-up", nameFr: "Curl-up", muscleGroup: "Abdominaux", gifUrl: gif("abs", "curl-up"), howTo: "Allongé sur le dos, une jambe pliée et l'autre tendue, décolle légèrement la tête et les épaules du sol en gardant le bas du dos plaqué au sol." },
  { slug: "air-bike", nameFr: "Vélo (crunch croisé)", muscleGroup: "Abdominaux", gifUrl: gif("abs", "air-bike"), howTo: "Allongé sur le dos, mains derrière la tête, pédale en amenant alternativement chaque coude vers le genou opposé qui se replie." },
  { slug: "dead-bug", nameFr: "Dead bug", muscleGroup: "Abdominaux", gifUrl: gif("abs", "dead-bug"), howTo: "Allongé sur le dos, bras tendus vers le plafond et genoux pliés à 90°, descends lentement un bras et la jambe opposée vers le sol sans que le bas du dos ne décolle, puis reviens et alterne." },
  { slug: "hanging-leg-raise", nameFr: "Relevé de jambes suspendu", muscleGroup: "Abdominaux", gifUrl: gif("abs", "hanging-leg-raise"), howTo: "Suspendu à la barre, jambes tendues, relève-les jusqu'à l'horizontale (ou plus haut) en gardant le buste stable, puis redescends en contrôlant." },
  { slug: "captains-chair-straight-leg-raise", nameFr: "Relevé de jambes à la chaise romaine", muscleGroup: "Abdominaux", gifUrl: gif("abs", "captains-chair-straight-leg-raise"), howTo: "En appui sur les avant-bras dans une chaise romaine, relève les jambes tendues jusqu'à l'horizontale en évitant de te balancer." },
  { slug: "butt-ups", nameFr: "Butt-ups", muscleGroup: "Abdominaux", gifUrl: gif("abs", "butt-ups"), howTo: "Position de gainage sur les avant-bras, remonte le bassin vers le plafond en formant un pic avec le corps, puis redescends en position de planche." },
  { slug: "inchworm", nameFr: "Inchworm", muscleGroup: "Abdominaux", gifUrl: gif("abs", "inchworm"), howTo: "Debout, plie le buste vers l'avant et pose les mains au sol, avance les mains jusqu'à la position de planche, puis ramène les pieds vers les mains en gardant les jambes presque tendues." },
  { slug: "front-plank-with-twist", nameFr: "Planche avec rotation", muscleGroup: "Abdominaux", gifUrl: gif("abs", "front-plank-with-twist"), howTo: "En position de planche sur les avant-bras, fais pivoter le bassin d'un côté puis de l'autre en gardant le gainage, sans que les hanches ne touchent le sol." },
  { slug: "bodyweight-incline-side-plank", nameFr: "Planche latérale inclinée", muscleGroup: "Abdominaux", gifUrl: gif("abs", "bodyweight-incline-side-plank"), howTo: "En appui sur un avant-bras et le côté du pied, corps aligné en diagonale, maintiens la position en gardant les hanches hautes et le corps gainé." },

  // Jambes
  { slug: "sissy-squat", nameFr: "Sissy squat", muscleGroup: "Jambes", gifUrl: gif("quads", "sissy-squat"), howTo: "Debout, en te tenant à un appui si besoin, penche le buste en arrière et plie les genoux en les avançant, corps aligné des genoux à la tête, jusqu'à sentir un fort étirement des quadriceps, puis remonte." },
  { slug: "split-squats", nameFr: "Fentes bulgares (split squat)", muscleGroup: "Jambes", gifUrl: gif("quads", "split-squats"), howTo: "Un pied surélevé derrière toi sur un support, descends en pliant le genou avant jusqu'à ce que la cuisse soit parallèle au sol, puis repousse — alterne les jambes." },
  { slug: "forward-jump", nameFr: "Saut en avant", muscleGroup: "Jambes", gifUrl: gif("quads", "forward-jump"), howTo: "Depuis une position debout ou légèrement fléchie, saute vers l'avant en utilisant l'élan des bras, réceptionne en pliant les genoux pour amortir." },
  { slug: "backward-jump", nameFr: "Saut arrière", muscleGroup: "Jambes", gifUrl: gif("quads", "backward-jump"), howTo: "Même principe que le saut en avant mais vers l'arrière — attention à bien regarder derrière toi avant de sauter et à amortir la réception." },
  { slug: "quick-feet-v-2", nameFr: "Pas chassés rapides", muscleGroup: "Jambes", gifUrl: gif("quads", "quick-feet-v-2"), howTo: "Sur place, alterne rapidement l'appui des pieds au sol en petits pas légers, comme pour \"courir sur place\" le plus vite possible, buste légèrement penché en avant." },

  // Fessiers
  { slug: "jump-squat", nameFr: "Squat sauté", muscleGroup: "Fessiers", gifUrl: gif("glutes", "jump-squat"), howTo: "Descends en squat (cuisses parallèles au sol), puis pousse explosivement à travers les jambes pour sauter, réceptionne en pliant les genoux pour amortir et enchaîne directement le squat suivant." },
  { slug: "curtsey-squat", nameFr: "Fente croisée (curtsey squat)", muscleGroup: "Fessiers", gifUrl: gif("glutes", "curtsey-squat"), howTo: "Depuis la position debout, recule une jambe en la croisant derrière l'autre en diagonale, plie les deux genoux jusqu'à ce que la cuisse avant soit parallèle au sol, puis repousse." },
  { slug: "forward-lunge-male", nameFr: "Fentes avant", muscleGroup: "Fessiers", gifUrl: gif("glutes", "forward-lunge-male"), howTo: "Avance une jambe et plie les deux genoux jusqu'à 90°, le genou arrière frôlant le sol sans le toucher, puis repousse pour revenir debout — alterne les jambes." },
  { slug: "flutter-kicks", nameFr: "Battements de jambes (flutter kicks)", muscleGroup: "Fessiers", gifUrl: gif("glutes", "flutter-kicks"), howTo: "Allongé sur le dos, jambes tendues légèrement décollées du sol, effectue de petits battements alternés de haut en bas en gardant le bas du dos plaqué au sol." },
  { slug: "glute-bridge-march", nameFr: "Pont fessier + marche", muscleGroup: "Fessiers", gifUrl: gif("glutes", "glute-bridge-march"), howTo: "En position de pont fessier (bassin décollé du sol, épaules au sol), lève alternativement un genou vers la poitrine sans laisser le bassin redescendre." },
  { slug: "low-glute-bridge-on-floor", nameFr: "Pont fessier au sol", muscleGroup: "Fessiers", gifUrl: gif("glutes", "low-glute-bridge-on-floor"), howTo: "Allongé sur le dos, genoux pliés, pieds à plat au sol, décolle le bassin en contractant les fessiers jusqu'à aligner épaules-hanches-genoux, puis redescends en contrôlant." },

  // Mollets
  { slug: "bodyweight-standing-calf-raise", nameFr: "Extension mollets debout", muscleGroup: "Mollets", gifUrl: gif("calves", "bodyweight-standing-calf-raise"), howTo: "Debout, monte sur la pointe des pieds en contractant les mollets, marque un temps d'arrêt en haut, puis redescends lentement les talons vers le sol." },

  // Cardio
  { slug: "burpee", nameFr: "Burpee", muscleGroup: "Cardio", gifUrl: gif("cardio", "burpee"), howTo: "Depuis debout, accroupis-toi et pose les mains au sol, envoie les jambes en arrière pour une position de planche, ramène les pieds vers les mains, puis saute en l'air en tendant les bras au-dessus de la tête." },
  { slug: "jack-burpee", nameFr: "Burpee jumping jack", muscleGroup: "Cardio", gifUrl: gif("cardio", "jack-burpee"), howTo: "Même enchaînement que le burpee, mais termine par un saut jumping jack (jambes écartées, bras levés) au lieu d'un saut simple." },
  { slug: "mountain-climber", nameFr: "Mountain climber", muscleGroup: "Cardio", gifUrl: gif("cardio", "mountain-climber"), howTo: "En position de planche haute (bras tendus), ramène rapidement un genou vers la poitrine puis l'autre, en alternant comme si tu courais à l'horizontale, bassin stable." },
  { slug: "jump-rope", nameFr: "Corde à sauter", muscleGroup: "Cardio", gifUrl: gif("cardio", "jump-rope"), howTo: "Fais tourner la corde avec les poignets, saute légèrement au moment où elle passe sous tes pieds, en restant sur la pointe des pieds et les genoux légèrement fléchis." },
  { slug: "star-jump-male", nameFr: "Jumping jack (étoile)", muscleGroup: "Cardio", gifUrl: gif("cardio", "star-jump-male"), howTo: "Debout, saute en écartant simultanément les jambes et en levant les bras au-dessus de la tête, puis reviens à la position de départ en un seul saut." },
  { slug: "bear-crawl", nameFr: "Ours (bear crawl)", muscleGroup: "Cardio", gifUrl: gif("cardio", "bear-crawl"), howTo: "En appui sur les mains et la pointe des pieds, genoux légèrement décollés du sol, avance en faisant progresser la main et le pied opposés en même temps, dos plat." },
  { slug: "high-knee-against-wall", nameFr: "Montées de genoux au mur", muscleGroup: "Cardio", gifUrl: gif("cardio", "high-knee-against-wall"), howTo: "Face à un mur, une main en appui, monte rapidement les genoux en alternance le plus haut possible en gardant le buste droit." },
  { slug: "walking-high-knees-lunge", nameFr: "Montées de genoux en marchant", muscleGroup: "Cardio", gifUrl: gif("cardio", "walking-high-knees-lunge"), howTo: "En marchant, ramène alternativement chaque genou vers la poitrine avec un léger saut sur la jambe d'appui à chaque pas." },
  { slug: "skater-hops", nameFr: "Sauts de patineur", muscleGroup: "Cardio", gifUrl: gif("cardio", "skater-hops"), howTo: "Saute latéralement d'un pied sur l'autre comme un patineur, en croisant légèrement la jambe libre derrière la jambe d'appui à chaque réception." },
];

export function findLibraryExercise(slug: string): LibraryExercise | null {
  return CALISTHENICS_LIBRARY.find((exercise) => exercise.slug === slug) ?? null;
}

export const MUSCLE_GROUPS = Array.from(
  new Set(CALISTHENICS_LIBRARY.map((exercise) => exercise.muscleGroup)),
);
