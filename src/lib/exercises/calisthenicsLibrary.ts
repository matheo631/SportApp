export interface LibraryExercise {
  slug: string;
  nameFr: string;
  muscleGroup: string;
  gifUrl: string;
}

// GIFs servis par ExerciseGymGifsDB (github.com/JahelCuadrado/ExerciseGymGifsDB),
// statique, gratuit, sans clé API, via le CDN jsDelivr. Version figée (@v1.1.0)
// pour que les URLs restent stables même si le dépôt évolue plus tard.
const GIF_BASE =
  "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0";

function gif(bodyPart: string, slug: string): string {
  return `${GIF_BASE}/${bodyPart}/${slug}.gif`;
}

export const CALISTHENICS_LIBRARY: LibraryExercise[] = [
  // Pectoraux
  { slug: "chest-dip", nameFr: "Dips (pectoraux)", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "chest-dip") },
  { slug: "chest-dip-on-straight-bar", nameFr: "Dips sur barre droite", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "chest-dip-on-straight-bar") },
  { slug: "clap-push-up", nameFr: "Pompes claquées", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "clap-push-up") },
  { slug: "decline-push-up", nameFr: "Pompes déclinées", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "decline-push-up") },
  { slug: "deep-push-up", nameFr: "Pompes amplitude complète", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "deep-push-up") },
  { slug: "archer-push-up", nameFr: "Pompes archer", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "archer-push-up") },
  { slug: "chest-tap-push-up-male", nameFr: "Pompes avec tape poitrine", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "chest-tap-push-up-male") },
  { slug: "drop-push-up", nameFr: "Pompes avec chute", muscleGroup: "Pectoraux", gifUrl: gif("pectorals", "drop-push-up") },

  // Bras (triceps)
  { slug: "diamond-push-up", nameFr: "Pompes diamant", muscleGroup: "Bras", gifUrl: gif("triceps", "diamond-push-up") },
  { slug: "close-grip-push-up", nameFr: "Pompes prise serrée", muscleGroup: "Bras", gifUrl: gif("triceps", "close-grip-push-up") },
  { slug: "close-grip-push-up-on-knees", nameFr: "Pompes prise serrée (genoux)", muscleGroup: "Bras", gifUrl: gif("triceps", "close-grip-push-up-on-knees") },
  { slug: "bench-dip-on-floor", nameFr: "Dips au sol", muscleGroup: "Bras", gifUrl: gif("triceps", "bench-dip-on-floor") },
  { slug: "bench-dip-knees-bent", nameFr: "Dips banc, jambes fléchies", muscleGroup: "Bras", gifUrl: gif("triceps", "bench-dip-knees-bent") },
  { slug: "body-up", nameFr: "Body-up", muscleGroup: "Bras", gifUrl: gif("triceps", "body-up") },

  // Dos
  { slug: "pull-up", nameFr: "Tractions prise pronation", muscleGroup: "Dos", gifUrl: gif("lats", "pull-up") },
  { slug: "chin-up", nameFr: "Tractions prise supination", muscleGroup: "Dos", gifUrl: gif("lats", "chin-up") },
  { slug: "wide-grip-pull-up", nameFr: "Tractions prise large", muscleGroup: "Dos", gifUrl: gif("lats", "wide-grip-pull-up") },
  { slug: "close-grip-chin-up", nameFr: "Tractions prise serrée", muscleGroup: "Dos", gifUrl: gif("lats", "close-grip-chin-up") },
  { slug: "pull-up-neutral-grip", nameFr: "Tractions prise neutre", muscleGroup: "Dos", gifUrl: gif("lats", "pull-up-neutral-grip") },
  { slug: "l-pull-up", nameFr: "Tractions en L", muscleGroup: "Dos", gifUrl: gif("lats", "l-pull-up") },
  { slug: "archer-pull-up", nameFr: "Tractions archer", muscleGroup: "Dos", gifUrl: gif("lats", "archer-pull-up") },
  { slug: "one-arm-chin-up", nameFr: "Traction à un bras", muscleGroup: "Dos", gifUrl: gif("lats", "one-arm-chin-up") },
  { slug: "muscle-up", nameFr: "Muscle-up", muscleGroup: "Dos", gifUrl: gif("lats", "muscle-up") },
  { slug: "kipping-muscle-up", nameFr: "Muscle-up kipping", muscleGroup: "Dos", gifUrl: gif("lats", "kipping-muscle-up") },
  { slug: "inverted-row", nameFr: "Rowing inversé", muscleGroup: "Dos", gifUrl: gif("upper-back", "inverted-row") },
  { slug: "inverted-row-bent-knees", nameFr: "Rowing inversé, jambes fléchies", muscleGroup: "Dos", gifUrl: gif("upper-back", "inverted-row-bent-knees") },
  { slug: "bodyweight-standing-row", nameFr: "Rowing debout au poids du corps", muscleGroup: "Dos", gifUrl: gif("upper-back", "bodyweight-standing-row") },
  { slug: "rope-climb", nameFr: "Grimper de corde", muscleGroup: "Dos", gifUrl: gif("upper-back", "rope-climb") },

  // Abdominaux / gainage
  { slug: "front-lever", nameFr: "Front lever", muscleGroup: "Abdominaux", gifUrl: gif("abs", "front-lever") },
  { slug: "full-planche", nameFr: "Planche complète (Planche)", muscleGroup: "Abdominaux", gifUrl: gif("abs", "full-planche") },
  { slug: "frog-planche", nameFr: "Planche grenouille", muscleGroup: "Abdominaux", gifUrl: gif("abs", "frog-planche") },
  { slug: "lean-planche", nameFr: "Planche penchée", muscleGroup: "Abdominaux", gifUrl: gif("abs", "lean-planche") },
  { slug: "full-maltese", nameFr: "Maltese complet", muscleGroup: "Abdominaux", gifUrl: gif("abs", "full-maltese") },
  { slug: "flag", nameFr: "Human flag", muscleGroup: "Abdominaux", gifUrl: gif("abs", "flag") },
  { slug: "l-sit-on-floor", nameFr: "L-sit au sol", muscleGroup: "Abdominaux", gifUrl: gif("abs", "l-sit-on-floor") },
  { slug: "gorilla-chin", nameFr: "Traction gorille", muscleGroup: "Abdominaux", gifUrl: gif("abs", "gorilla-chin") },
  { slug: "crunch-floor", nameFr: "Crunch au sol", muscleGroup: "Abdominaux", gifUrl: gif("abs", "crunch-floor") },
  { slug: "curl-up", nameFr: "Curl-up", muscleGroup: "Abdominaux", gifUrl: gif("abs", "curl-up") },
  { slug: "air-bike", nameFr: "Vélo (crunch croisé)", muscleGroup: "Abdominaux", gifUrl: gif("abs", "air-bike") },
  { slug: "dead-bug", nameFr: "Dead bug", muscleGroup: "Abdominaux", gifUrl: gif("abs", "dead-bug") },
  { slug: "hanging-leg-raise", nameFr: "Relevé de jambes suspendu", muscleGroup: "Abdominaux", gifUrl: gif("abs", "hanging-leg-raise") },
  { slug: "captains-chair-straight-leg-raise", nameFr: "Relevé de jambes à la chaise romaine", muscleGroup: "Abdominaux", gifUrl: gif("abs", "captains-chair-straight-leg-raise") },
  { slug: "butt-ups", nameFr: "Butt-ups", muscleGroup: "Abdominaux", gifUrl: gif("abs", "butt-ups") },
  { slug: "inchworm", nameFr: "Inchworm", muscleGroup: "Abdominaux", gifUrl: gif("abs", "inchworm") },
  { slug: "front-plank-with-twist", nameFr: "Planche avec rotation", muscleGroup: "Abdominaux", gifUrl: gif("abs", "front-plank-with-twist") },
  { slug: "bodyweight-incline-side-plank", nameFr: "Planche latérale inclinée", muscleGroup: "Abdominaux", gifUrl: gif("abs", "bodyweight-incline-side-plank") },

  // Jambes
  { slug: "sissy-squat", nameFr: "Sissy squat", muscleGroup: "Jambes", gifUrl: gif("quads", "sissy-squat") },
  { slug: "split-squats", nameFr: "Fentes bulgares (split squat)", muscleGroup: "Jambes", gifUrl: gif("quads", "split-squats") },
  { slug: "forward-jump", nameFr: "Saut en avant", muscleGroup: "Jambes", gifUrl: gif("quads", "forward-jump") },
  { slug: "backward-jump", nameFr: "Saut arrière", muscleGroup: "Jambes", gifUrl: gif("quads", "backward-jump") },
  { slug: "quick-feet-v-2", nameFr: "Pas chassés rapides", muscleGroup: "Jambes", gifUrl: gif("quads", "quick-feet-v-2") },

  // Fessiers
  { slug: "jump-squat", nameFr: "Squat sauté", muscleGroup: "Fessiers", gifUrl: gif("glutes", "jump-squat") },
  { slug: "curtsey-squat", nameFr: "Fente croisée (curtsey squat)", muscleGroup: "Fessiers", gifUrl: gif("glutes", "curtsey-squat") },
  { slug: "forward-lunge-male", nameFr: "Fentes avant", muscleGroup: "Fessiers", gifUrl: gif("glutes", "forward-lunge-male") },
  { slug: "flutter-kicks", nameFr: "Battements de jambes (flutter kicks)", muscleGroup: "Fessiers", gifUrl: gif("glutes", "flutter-kicks") },
  { slug: "glute-bridge-march", nameFr: "Pont fessier + marche", muscleGroup: "Fessiers", gifUrl: gif("glutes", "glute-bridge-march") },
  { slug: "low-glute-bridge-on-floor", nameFr: "Pont fessier au sol", muscleGroup: "Fessiers", gifUrl: gif("glutes", "low-glute-bridge-on-floor") },

  // Mollets
  { slug: "bodyweight-standing-calf-raise", nameFr: "Extension mollets debout", muscleGroup: "Mollets", gifUrl: gif("calves", "bodyweight-standing-calf-raise") },

  // Cardio
  { slug: "burpee", nameFr: "Burpee", muscleGroup: "Cardio", gifUrl: gif("cardio", "burpee") },
  { slug: "jack-burpee", nameFr: "Burpee jumping jack", muscleGroup: "Cardio", gifUrl: gif("cardio", "jack-burpee") },
  { slug: "mountain-climber", nameFr: "Mountain climber", muscleGroup: "Cardio", gifUrl: gif("cardio", "mountain-climber") },
  { slug: "jump-rope", nameFr: "Corde à sauter", muscleGroup: "Cardio", gifUrl: gif("cardio", "jump-rope") },
  { slug: "star-jump-male", nameFr: "Jumping jack (étoile)", muscleGroup: "Cardio", gifUrl: gif("cardio", "star-jump-male") },
  { slug: "bear-crawl", nameFr: "Ours (bear crawl)", muscleGroup: "Cardio", gifUrl: gif("cardio", "bear-crawl") },
  { slug: "high-knee-against-wall", nameFr: "Montées de genoux au mur", muscleGroup: "Cardio", gifUrl: gif("cardio", "high-knee-against-wall") },
  { slug: "walking-high-knees-lunge", nameFr: "Montées de genoux en marchant", muscleGroup: "Cardio", gifUrl: gif("cardio", "walking-high-knees-lunge") },
  { slug: "skater-hops", nameFr: "Sauts de patineur", muscleGroup: "Cardio", gifUrl: gif("cardio", "skater-hops") },
];

export function findLibraryExercise(slug: string): LibraryExercise | null {
  return CALISTHENICS_LIBRARY.find((exercise) => exercise.slug === slug) ?? null;
}

export const MUSCLE_GROUPS = Array.from(
  new Set(CALISTHENICS_LIBRARY.map((exercise) => exercise.muscleGroup)),
);
