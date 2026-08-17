// Regénère src/lib/exercises/exerciseLibrary.ts à partir du dataset complet
// ExerciseGymGifsDB (~1300 exercices, toutes catégories de matériel).
//
// Le champ "instructions" de la source est un texte templaté (une poignée de
// variantes selon catégorie/matériel, avec substitution du nom du muscle) —
// voir README §7 (2026-08-17, import complet). On le traduit proprement en
// français plutôt que de le garder tel quel (générique en anglais). Les noms
// d'exercice sont traduits par dictionnaire + composition algorithmique (pas
// une traduction individuelle des ~1300 noms) : voir PHRASE_OVERRIDES pour les
// cas particuliers corrigés à la main, et le README pour les limites connues.
//
// Les howTo des ~104 mouvements callisthénie déjà présents (écrits à la main)
// sont préservés tels quels par correspondance de slug.
//
// Usage : node scripts/generate-exercise-library.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.join(__dirname, "../src/lib/exercises/exerciseLibrary.ts");
const HAND_WRITTEN_PATH = path.join(__dirname, "../src/lib/exercises/handWrittenExercises.ts");
const EXERCISES_URL =
  "https://raw.githubusercontent.com/JahelCuadrado/ExerciseGymGifsDB/main/api/en/exercises.json";
const GIF_BASE = "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0";

// ============================================================
// Dictionnaires de traduction
// ============================================================

const EQUIPMENT_FR = {
  bodyweight: "Poids du corps",
  dumbbell: "Haltères",
  barbell: "Barre",
  cable: "Poulie",
  band: "Élastique",
  kettlebell: "Kettlebell",
  machine: "Machine guidée",
  "ez-bar": "Barre EZ",
  smith: "Smith machine",
  lever: "Machine à levier",
  sled: "Traîneau",
  other: "Autre matériel",
};

const OPENER_FR = {
  bodyweight: "Prends la position de départ, corps bien aligné.",
  dumbbell: "Attrape un haltère dans chaque main (ou celui indiqué) avec une charge adaptée.",
  barbell: "Charge la barre avec un poids adapté et prends la position de départ.",
  cable: "Règle la poulie à la hauteur requise et sélectionne la charge.",
  band: "Fixe l'élastique et maintiens une tension initiale.",
  kettlebell: "Attrape le kettlebell avec une charge adaptée et prends la position.",
  machine: "Règle la machine à ta taille et sélectionne la charge.",
  "ez-bar": "Charge la barre EZ avec un poids adapté et empoigne-la fermement.",
  smith: "Positionne la barre du Smith machine à la bonne hauteur.",
  lever: "Règle la machine à ta taille et sélectionne la charge.",
  sled: "Prépare le matériel et prends la position de départ.",
  other: "Prépare le matériel et prends la position de départ.",
};

// muscle (API) -> groupe large utilisé pour le filtre par catégorie du picker
const MUSCLE_GROUP_FR = {
  abductors: "Jambes",
  abs: "Abdominaux",
  adductors: "Jambes",
  biceps: "Bras",
  calves: "Mollets",
  cardio: "Cardio",
  delts: "Épaules",
  forearms: "Bras",
  glutes: "Fessiers",
  hamstrings: "Fessiers",
  lats: "Dos",
  "levator-scapulae": "Dos",
  pectorals: "Pectoraux",
  quads: "Jambes",
  "serratus-anterior": "Dos",
  spine: "Abdominaux",
  traps: "Dos",
  triceps: "Bras",
  "upper-back": "Dos",
};

// muscle (API) -> groupe nominal complet ("les X") pour les phrases d'instructions
const MUSCLE_PHRASE_FR = {
  abductors: "les abducteurs",
  abs: "les abdominaux",
  adductors: "les adducteurs",
  biceps: "les biceps",
  calves: "les mollets",
  delts: "les épaules",
  forearms: "les avant-bras",
  glutes: "les fessiers",
  hamstrings: "les ischio-jambiers",
  lats: "les dorsaux",
  "levator-scapulae": "l'élévateur de la scapula",
  pectorals: "les pectoraux",
  quads: "les quadriceps",
  "serratus-anterior": "le dentelé antérieur",
  spine: "le bas du dos",
  traps: "les trapèzes",
  triceps: "les triceps",
  "upper-back": "le haut du dos",
};

const STRENGTH_LINES = {
  l3: "Effectue le mouvement de façon contrôlée, en gardant une bonne technique.",
  l4: "Reviens à la position de départ en contrôlant la phase excentrique.",
  l5: "Respiration : expire à l'effort, inspire au retour.",
};
const STRETCH_LINES = {
  l3: "Maintiens la position 20 à 40 secondes en respirant profondément.",
  l4: "Reviens lentement à la position de départ, répète si besoin.",
};
const PLYO_LINES = {
  l2: "Effectue une brève flexion pour créer de la tension.",
  l3: "Exécute le mouvement de façon explosive et réceptionne-toi avec contrôle.",
  l4: "Réceptionne-toi en douceur en amortissant avec les jambes et le gainage, puis enchaîne la répétition suivante.",
};
const CARDIO_LINES = {
  l2: "Garde un rythme régulier adapté à ton niveau.",
  l3: "Gaine ton buste et garde une posture droite tout du long.",
  l4: "Continue pendant la durée ou le nombre de répétitions prévu.",
};

function buildHowTo(ex) {
  const opener = OPENER_FR[ex.equipment] ?? OPENER_FR.bodyweight;
  if (ex.category === "stretching") {
    const phrase = MUSCLE_PHRASE_FR[ex.muscle] ?? "la zone ciblée";
    return [
      opener,
      `Prends la position d'étirement pour ${phrase}.`,
      STRETCH_LINES.l3,
      STRETCH_LINES.l4,
    ].join(" ");
  }
  if (ex.category === "plyometrics") {
    return [opener, PLYO_LINES.l2, PLYO_LINES.l3, PLYO_LINES.l4].join(" ");
  }
  if (ex.category === "cardio") {
    return [opener, CARDIO_LINES.l2, CARDIO_LINES.l3, CARDIO_LINES.l4].join(" ");
  }
  // strength (par défaut)
  const phrase = MUSCLE_PHRASE_FR[ex.muscle] ?? "la zone ciblée";
  return [
    opener,
    `Engage ${phrase} avant d'initier le mouvement.`,
    STRENGTH_LINES.l3,
    STRENGTH_LINES.l4,
    STRENGTH_LINES.l5,
  ].join(" ");
}

// ---- Traduction des noms ----

// Cas particuliers corrigés à la main : nom anglais (minuscules) -> nom français.
// Vérifiés un par un pour les mouvements les plus connus/recherchés, où la
// composition algorithmique donnerait un résultat faux ou trop littéral.
const PHRASE_OVERRIDES = new Map(
  Object.entries({
    "leg press": "Presse à cuisses",
    "hack squat": "Hack squat",
    "leg extension": "Extension des jambes",
    "leg curl": "Leg curl",
    "seated leg curl": "Leg curl assis",
    "lying leg curl": "Leg curl allongé",
    "hip thrust": "Hip thrust",
    "barbell hip thrust": "Hip thrust barre",
    "glute bridge": "Pont fessier",
    "romanian deadlift": "Soulevé de terre roumain",
    "sumo deadlift": "Soulevé de terre sumo",
    "stiff leg deadlift": "Soulevé de terre jambes tendues",
    "good morning": "Good morning",
    "face pull": "Face pull",
    "lat pulldown": "Tirage vertical",
    "seated cable row": "Rowing assis à la poulie",
    "farmers walk": "Marche du fermier",
    "goblet squat": "Squat goblet",
    "pistol squat": "Pistol squat",
    "box jump": "Saut sur box",
    "battle ropes": "Battle rope",
    "mountain climber": "Grimpeur",
    "jumping jack": "Jumping jack",
    "russian twist": "Russian twist",
    "turkish get up": "Turkish get-up",
    "arnold press": "Développé Arnold",
    "zottman curl": "Curl Zottman",
    "skull crusher": "Skull crusher",
    "pallof press": "Pallof press",
  }),
);

// Groupes de mots à ignorer purement et simplement (artefacts du dataset,
// variantes de prise de vue/genre du GIF, tags de version) — sans valeur
// d'information pour l'utilisateur.
const DROP_TOKENS = new Set(["male", "female", "pov", "v2", "v3", "exercise", "the", "a", "of", "and"]);

// Mouvement de base (nom de l'exercice) — le token le plus significatif du
// nom, cherché en partant de la fin (le mot-tête est généralement en dernier
// en anglais, ex. "Seated Dumbbell Shoulder Press" -> "press").
const BASE_FR = {
  curl: "Curl", curls: "Curl",
  press: "Développé", presses: "Développé",
  raise: "Élévation", raises: "Élévation", raised: "Élévation",
  row: "Rowing",
  extension: "Extension",
  fly: "Écarté", flys: "Écarté", flyes: "Écarté",
  squat: "Squat", squats: "Squat", squatting: "Squat",
  lunge: "Fente",
  deadlift: "Soulevé de terre",
  shrug: "Haussement d'épaules",
  dip: "Dip", dips: "Dip",
  plank: "Planche",
  crunch: "Crunch", crunches: "Crunch",
  pulldown: "Tirage",
  pushdown: "Extension à la poulie haute",
  pullover: "Pull-over",
  kickback: "Kickback", kickbacks: "Kickback",
  twist: "Rotation", twists: "Rotation", twisting: "Rotation", twisted: "Rotation",
  bridge: "Pont",
  stretch: "Étirement",
  jump: "Saut", jumps: "Saut",
  run: "Course",
  climb: "Grimper",
  march: "Marche",
  walk: "Marche", walking: "Marche",
  thruster: "Thruster",
  snatch: "Arraché",
  jerk: "Jeté",
  clean: "Épaulé",
  swing: "Swing",
  abduction: "Abduction",
  adduction: "Adduction",
  rotation: "Rotation",
  bend: "Flexion", bends: "Flexion",
  lift: "Levée", lifting: "Levée",
  throw: "Lancer",
  drag: "Traction au sol",
  hyperextension: "Hyperextension",
  reach: "Extension",
  tuck: "Groupé",
  tilt: "Bascule",
  flexion: "Flexion",
  kick: "Battement", kicks: "Battement",
  hug: "Étreinte",
  squeeze: "Contraction",
  hop: "Saut", hops: "Saut",
  sprint: "Sprint", sprints: "Sprint",
  crawl: "Déplacement quadrupédique",
  drive: "Poussée",
  burpee: "Burpee",
  thrust: "Poussée de hanches", thrusts: "Poussée de hanches",
  pass: "Passe",
  catch: "Réception",
  slam: "Slam",
  flip: "Flip",
  cycle: "Pédalage",
  carry: "Portée",
  rollout: "Roulement", rollerout: "Roulement",
  chair: "Chaise",
  hang: "Suspension",
  circle: "Cercle", circles: "Cercle",
  rock: "Balancement", rocking: "Balancement",
  slide: "Glissé",
};

// Mots désignant une zone du corps quand ils qualifient le mouvement de base
// (ex. "shoulder press" -> "Développé épaules").
const BODYPART_FR = {
  arm: "bras", arms: "bras",
  leg: "jambes", legs: "jambes", legged: "jambe",
  hip: "hanche",
  knee: "genou", knees: "genoux",
  wrist: "poignet",
  elbow: "coude",
  shoulder: "épaules",
  chest: "pectoraux",
  back: "dos",
  calf: "mollets", calves: "mollets",
  glute: "fessiers", glutes: "fessiers", gluteus: "fessiers",
  hamstring: "ischio-jambiers",
  quad: "quadriceps", quads: "quadriceps",
  bicep: "biceps", biceps: "biceps",
  tricep: "triceps", triceps: "triceps",
  delt: "deltoïdes", delts: "deltoïdes", deltoid: "deltoïdes",
  lat: "dorsaux", lats: "dorsaux",
  neck: "nuque",
  toe: "orteils", toes: "orteils",
  finger: "doigt",
  ankle: "cheville", ankles: "chevilles",
  spine: "rachis",
  oblique: "obliques",
  pelvic: "pelvien",
  groin: "aine",
  forearm: "avant-bras",
  trap: "trapèzes", traps: "trapèzes",
  scapula: "scapula",
  pectoralis: "pectoraux",
  sternum: "sternum",
  femoral: "fémoral",
};

// Modificateurs de position/prise/angle — affichés entre parenthèses après le
// nom du mouvement, dans le même esprit que les entrées écrites à la main
// (ex. "Pompes prise serrée (genoux)").
const MODIFIER_FR = {
  seated: "assis", standing: "debout", lying: "allongé", kneeling: "à genoux",
  prone: "sur le ventre", supine: "sur le dos", sitted: "assis",
  reclining: "en arrière", hanging: "suspendu",
  incline: "incliné", decline: "décliné",
  close: "prise serrée", wide: "large", narrow: "resserré",
  reverse: "inversé", neutral: "prise neutre",
  underhand: "prise supination", overhand: "prise pronation",
  pronated: "pronation", supinated: "supination",
  pronation: "pronation", supination: "supination",
  overhead: "au-dessus de la tête", behind: "derrière",
  front: "avant", rear: "arrière", lateral: "latéral",
  upright: "vertical", bent: "buste penché", straight: "tendu",
  parallel: "parallèle", cross: "croisé", crossover: "croisé", crossovers: "croisé",
  diagonal: "diagonal", horizontal: "horizontal", vertical: "vertical",
  angled: "incliné", flat: "à plat",
  high: "haut", low: "bas", upper: "haut", lower: "bas",
  inner: "interne", outer: "externe", outside: "extérieur", inside: "intérieur",
  single: "unilatéral", double: "bilatéral",
  alternate: "alterné", alternating: "alterné",
  one: "à un bras", two: "à deux bras", both: "deux côtés",
  unilateral: "unilatéral", contralateral: "controlatéral",
  weighted: "lesté", assisted: "assisté",
  resistance: "résistance", banded: "avec élastique",
  suspended: "suspendu", elevated: "surélevé", supported: "en appui",
  fixed: "fixe", modified: "modifié",
  advanced: "avancé", intermediate: "intermédiaire", basic: "basique",
  dynamic: "dynamique", isometric: "isométrique",
  full: "complet", half: "demi", quarter: "quart",
  wall: "au mur", floor: "au sol", ball: "sur ballon",
  bench: "sur banc", step: "step",
  sumo: "sumo", sissy: "sissy", pistol: "pistol", goblet: "goblet",
  hack: "hack", donkey: "donkey", preacher: "au pupitre",
  romanian: "roumain", cuban: "cubain",
  military: "militaire", russian: "russe", turkish: "turc",
  korean: "coréen", hindu: "indien", french: "français",
  cossack: "cosaque", olympic: "olympique",
  stability: "stabilité", medicine: "médicinale", bosu: "Bosu",
  spider: "spider", windmill: "moulin", superman: "superman",
  cobra: "cobra", sphinx: "sphinx",
  frankenstein: "Frankenstein", monster: "monster",
  stork: "cigogne", archer: "archer",
  guillotine: "guillotine", zottman: "Zottman",
  bradford: "Bradford", pallof: "Pallof",
  jefferson: "Jefferson", scott: "Scott",
  extended: "en extension", stiff: "tendu",
};

// Mots de matériel — s'ils apparaissent dans le nom en plus du champ
// equipment (déjà affiché séparément dans l'app), on les retire du nom.
const EQUIPMENT_WORDS = new Set([
  "dumbbell", "dumbbells", "barbell", "cable", "band", "lever", "smith",
  "kettlebell", "bodyweight", "ez", "sled", "machine", "bar", "bars",
  "rope", "roller", "wheel", "towel", "attachment", "plate", "landmine",
  "cage", "pin", "strap", "straps", "ring", "trainer", "treadmill",
  "elliptical", "stepmill", "bike", "ergometer", "tire", "cambered",
]);

function translateToken(token) {
  return BASE_FR[token] ?? MODIFIER_FR[token] ?? BODYPART_FR[token] ?? null;
}

function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function translateName(ex) {
  const lower = ex.name.toLowerCase();
  const override = PHRASE_OVERRIDES.get(lower);
  if (override) return override;

  let tokens = lower
    .replace(/[()]/g, " ")
    .split(/[\s-]+/)
    .map((t) => t.replace(/[^a-z0-9']/g, ""))
    .filter((t) => t && !DROP_TOKENS.has(t) && !/^\d+$/.test(t));

  tokens = tokens.filter((t) => !EQUIPMENT_WORDS.has(t));

  let baseIdx = -1;
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (BASE_FR[tokens[i]]) {
      baseIdx = i;
      break;
    }
  }

  if (baseIdx === -1) {
    // Pas de mouvement de base reconnu : on traduit ce qu'on peut token par
    // token et on assemble tel quel (repli honnête plutôt qu'un crash).
    const translated = tokens.map((t) => translateToken(t) ?? capitalizeFirst(t));
    return capitalizeFirst(translated.join(" ").trim()) || ex.name;
  }

  const headParts = [BASE_FR[tokens[baseIdx]]];
  const secondaryMoves = [];
  const rest = [...tokens.slice(0, baseIdx), ...tokens.slice(baseIdx + 1)];
  const modifiers = [];

  for (const t of rest) {
    if (BASE_FR[t]) {
      // Un deuxième mot-mouvement dans le même nom (ex. "Knee Raise Throw") :
      // on le rattache à la tête du nom plutôt que de le glisser au milieu
      // des modificateurs de posture/prise, ce qui serait trompeur.
      secondaryMoves.push(BASE_FR[t]);
    } else if (BODYPART_FR[t]) {
      headParts.push(BODYPART_FR[t]);
    } else if (MODIFIER_FR[t]) {
      modifiers.push(MODIFIER_FR[t]);
    }
    // sinon : token inconnu, silencieusement omis (repli minoritaire — voir
    // README pour les limites connues de cette traduction algorithmique)
  }

  let name = headParts.join(" ");
  if (secondaryMoves.length > 0) {
    name += ` + ${[...new Set(secondaryMoves)].join(" + ")}`;
  }
  if (modifiers.length > 0) {
    // dédoublonne (ex. "assis, assis")
    const uniqueMods = [...new Set(modifiers)];
    name += ` (${uniqueMods.join(", ")})`;
  }
  return capitalizeFirst(name);
}

// ============================================================
// Récupération des howTo écrits à la main (préservés par slug)
// ============================================================

function loadHandWrittenEntries() {
  const source = readFileSync(HAND_WRITTEN_PATH, "utf8");
  const map = new Map();
  const entryRegex =
    /\{\s*slug:\s*"([^"]+)",\s*nameFr:\s*"((?:[^"\\]|\\.)*)",\s*howTo:\s*"((?:[^"\\]|\\.)*)"\s*\}/g;
  let match;
  while ((match = entryRegex.exec(source)) !== null) {
    const [, slug, nameFrEscaped, howToEscaped] = match;
    map.set(slug, {
      nameFr: JSON.parse(`"${nameFrEscaped}"`),
      howTo: JSON.parse(`"${howToEscaped}"`),
    });
  }
  return map;
}

// ============================================================
// Main
// ============================================================

async function main() {
  console.log("Fetching exercises.json…");
  const res = await fetch(EXERCISES_URL);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const { exercises, count } = await res.json();
  console.log(`Got ${exercises.length} exercises (dataset reports ${count}).`);

  const handWritten = loadHandWrittenEntries();
  console.log(`Loaded ${handWritten.size} hand-written entries to preserve.`);

  const entries = exercises.map((ex) => {
    const bodyPartFolder = ex.id.split("/")[0];
    const hand = handWritten.get(ex.slug);
    return {
      slug: ex.slug,
      nameFr: hand?.nameFr ?? translateName(ex),
      muscleGroup: MUSCLE_GROUP_FR[ex.muscle] ?? "Autre",
      equipment: ex.equipment,
      gifUrl: `${GIF_BASE}/${bodyPartFolder}/${ex.slug}.gif`,
      howTo: hand?.howTo ?? buildHowTo(ex),
      handWritten: Boolean(hand),
    };
  });

  const handWrittenUsed = entries.filter((e) => e.handWritten).length;
  console.log(`Matched ${handWrittenUsed}/${handWritten.size} hand-written entries by slug.`);

  const equipmentCounts = {};
  for (const e of entries) equipmentCounts[e.equipment] = (equipmentCounts[e.equipment] ?? 0) + 1;
  console.log("Equipment breakdown:", equipmentCounts);

  const lines = [];
  lines.push(`export type Equipment =`);
  lines.push(
    `  | ${Object.keys(EQUIPMENT_FR).map((k) => `"${k}"`).join("\n  | ")};`,
  );
  lines.push("");
  lines.push(`export const EQUIPMENT_LABELS_FR: Record<Equipment, string> = {`);
  for (const [key, label] of Object.entries(EQUIPMENT_FR)) {
    lines.push(`  "${key}": "${label}",`);
  }
  lines.push(`};`);
  lines.push("");
  lines.push(`export interface LibraryExercise {`);
  lines.push(`  slug: string;`);
  lines.push(`  nameFr: string;`);
  lines.push(`  muscleGroup: string;`);
  lines.push(`  equipment: Equipment;`);
  lines.push(`  gifUrl: string;`);
  lines.push(`  howTo: string;`);
  lines.push(`}`);
  lines.push("");
  lines.push(
    `export const MUSCLE_GROUPS = [${[...new Set(Object.values(MUSCLE_GROUP_FR))]
      .map((g) => `"${g}"`)
      .join(", ")}] as const;`,
  );
  lines.push("");
  lines.push(`export const EXERCISE_LIBRARY: LibraryExercise[] = [`);
  for (const e of entries) {
    lines.push(
      `  { slug: ${JSON.stringify(e.slug)}, nameFr: ${JSON.stringify(e.nameFr)}, muscleGroup: ${JSON.stringify(
        e.muscleGroup,
      )}, equipment: ${JSON.stringify(e.equipment)}, gifUrl: ${JSON.stringify(e.gifUrl)}, howTo: ${JSON.stringify(
        e.howTo,
      )} },`,
    );
  }
  lines.push(`];`);
  lines.push("");
  lines.push(`export function findLibraryExercise(slug: string): LibraryExercise | undefined {`);
  lines.push(`  return EXERCISE_LIBRARY.find((e) => e.slug === slug);`);
  lines.push(`}`);
  lines.push("");

  const header = `// Généré par scripts/generate-exercise-library.mjs — ne pas éditer à la main.
// Source : ExerciseGymGifsDB (https://github.com/JahelCuadrado/ExerciseGymGifsDB),
// ${entries.length} exercices, tous types de matériel confondus.
//
// nameFr : traduit par dictionnaire + composition algorithmique (voir le
// script), pas une traduction individuelle des ~1300 noms — quelques dizaines
// de cas connus corrigés à la main (PHRASE_OVERRIDES), le reste est une
// traduction correcte mais mécanique. Repasser \`node scripts/generate-exercise-library.mjs\`
// pour régénérer si le dataset source évolue (les howTo écrits à la main sont
// préservés automatiquement par correspondance de slug).
//
// howTo : les ${handWrittenUsed} mouvements callisthénie déjà curés à la main
// gardent leur texte détaillé ; pour les autres, description générée à partir
// des instructions structurées de la source (catégorie/matériel/muscle),
// traduites en français — plus générique que les entrées écrites à la main,
// mais correcte et honnête (voir README §7, 2026-08-17 import complet).

`;

  writeFileSync(OUTPUT_PATH, header + lines.join("\n"), "utf8");
  console.log(`Written ${entries.length} entries to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
