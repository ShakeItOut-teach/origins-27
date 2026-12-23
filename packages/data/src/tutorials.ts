/**
 * Les tutos (ADR 0068) : un par mécanique. Chacun dit ce qu'il apprend (des éléments de la table
 * de déblocage) : son chapitre est le palier du premier. Ses étapes disent où être et quoi
 * toucher ; l'interface montre le geste, elle ne décide de rien. Un test vérifie que tout ce qui
 * s'ouvre à l'écran a son tuto.
 */
import { z } from "zod";
import { BALANCE } from "./balance";
import { SEASON_DAYS, TUTORIAL_IDS, UI_ELEMENT_IDS } from "./ids";
import type { ResourceId, TutorialId, UiElementId } from "./ids";
import { UNLOCKS, elementTier } from "./unlocks";

/** Les endroits où une étape demande d'être : un onglet et sa rubrique. */
export const TUTORIAL_PLACES = [
  "cell",
  "map",
  "events",
  "calendar",
  "quests",
  "heroTeam",
  "contest",
  "rivals",
  "defense",
  "reports",
  "ranking",
  "gazette",
  "species",
  "apex",
  "museum",
  "allianceTechs",
  "allianceHelp",
  "researchCell",
  "researchTroops",
  "researchGenes",
  "researchCompanion",
] as const;
export type TutorialPlace = (typeof TUTORIAL_PLACES)[number];

/** Les repères à toucher. L'interface sait où chacun se trouve à l'écran. */
export const TUTORIAL_MARKS = [
  "cell",
  "slotFree",
  "slotNucleus",
  "slotRibosome",
  "slotNursery",
  "slotWall",
  "sheetAction",
  "arrivalBand",
  "cellTab",
  "missingOrganelle",
  "mutation",
  "mutationTake",
  "mutationConfirm",
  "genesRubric",
  "evolveTab",
  "place",
  "prey",
  "placeSend",
  "preySend",
  "autoHarvest",
  "train",
  "rankResearch",
  "rankMissing",
  "questClaim",
  "rival",
  "raidSend",
  "spySend",
  "nightSet",
  "worldOpen",
  // Le retour du tableau à la coupe : le chemin d'un repère qui n'existe que sur la coupe.
  "cutBack",
  "deposit",
  "depositSend",
  "migrateOpen",
  "predator",
  "evolution",
  "express",
  "drill",
  "drillBuy",
  "donate",
  "allianceHelp",
  "crisis",
  "alerts",
  // Le bouton qui ouvre les coffres d’arrivée, dans Héros (ADR 0147).
  "heroOpen",
] as const;
export type TutorialMark = (typeof TUTORIAL_MARKS)[number];

/**
 * Une étape : être à un endroit (faite tant qu'on y est), ou toucher un repère, une ou plusieurs
 * fois. `via` : les repères qui mènent au repère visé quand il n'est pas à l'écran (l'organite
 * dont la fiche porte le bouton), dans l'ordre où les chercher.
 */
export type TutorialStep =
  | { readonly at: TutorialPlace }
  | {
      readonly touch: TutorialMark;
      readonly times?: number | undefined;
      readonly via?: readonly TutorialMark[] | undefined;
    };

export interface Tutorial {
  readonly id: TutorialId;
  /** Ce qu'il apprend, dans la table de déblocage. */
  readonly ui: readonly UiElementId[];
  /** Son chapitre, s'il n'apprend aucun élément de la table. */
  readonly chapter?: number | undefined;
  readonly steps: readonly TutorialStep[];
}

const at = (place: TutorialPlace): TutorialStep => ({ at: place });
const touch = (mark: TutorialMark, ...via: TutorialMark[]): TutorialStep =>
  via.length > 0 ? { touch: mark, via } : { touch: mark };
const firstHarvests = UNLOCKS[1]?.condition?.atLeast ?? 1;
/** Le chemin de la grille des gènes : la rubrique Gènes, sinon l'onglet Cellule (ADR 0134). */
const TO_GENES: readonly TutorialMark[] = ["genesRubric", "evolveTab"];
const organelle = (slot: TutorialMark): TutorialStep[] => [
  at("cell"),
  touch(slot),
  touch("sheetAction", slot),
];

const TutorialSchema = z.object({
  id: z.enum(TUTORIAL_IDS),
  ui: z.array(z.enum(UI_ELEMENT_IDS)),
  chapter: z.number().int().min(0).optional(),
  steps: z
    .array(
      z.union([
        z.strictObject({ at: z.enum(TUTORIAL_PLACES) }),
        z.strictObject({
          touch: z.enum(TUTORIAL_MARKS),
          times: z.number().int().min(1).optional(),
          via: z.array(z.enum(TUTORIAL_MARKS)).optional(),
        }),
      ]),
    )
    .min(1),
});

export const TUTORIALS: readonly Tutorial[] = z.array(TutorialSchema).parse([
  // L’arrivée (ADR 0147) : les dix coffres d’arrivée d’abord, dans Héros › Coffres (ADR 0139),
  // puis la cellule, qu’on touche pour récolter. Les tutos du chapitre 0 s’enchaînent sans attente.
  { id: "Heroes", ui: ["heroes"], steps: [at("quests"), touch("heroOpen")] },
  {
    id: "Harvest",
    ui: ["cell", "sugarCounter"],
    steps: [at("cell"), { touch: "cell", times: firstHarvests }],
  },
  {
    id: "Build",
    ui: ["buildSlots", "productionRate", "constructionTimer"],
    steps: [at("cell"), touch("slotFree"), touch("sheetAction", "slotFree")],
  },
  {
    id: "BuildQueue",
    ui: ["buildQueue"],
    steps: [at("cell"), { touch: "sheetAction", times: 2, via: ["slotFree", "slotNucleus"] }],
  },
  {
    id: "Mutate",
    ui: ["mutationChoice", "creatureTraits"],
    // Toucher les gènes de la première ligne, les prendre, puis confirmer ce choix définitif
    // (ADR 0112) : dans la fenêtre, ou, fermée, dans Cellule › Gènes, où mènent l'onglet et la rubrique.
    steps: [
      { touch: "mutation", times: BALANCE.geneGrid.perRow, via: [...TO_GENES] },
      touch("mutationTake", ...TO_GENES),
      touch("mutationConfirm", ...TO_GENES),
    ],
  },
  { id: "Bricks", ui: ["bricksCounter"], steps: organelle("slotRibosome") },
  { id: "Nucleus", ui: ["upgradeButton"], steps: organelle("slotNucleus") },
  {
    id: "Expedition",
    ui: ["map", "energy"],
    steps: [at("map"), touch("place"), touch("placeSend", "place")],
  },
  { id: "Divide", ui: ["troops"], steps: [at("cell"), touch("train", "slotNursery")] },
  { id: "Hunt", ui: ["hunt"], steps: [at("map"), touch("prey"), touch("preySend", "prey")] },
  { id: "Chest", ui: ["dailyQuests", "stock"], steps: [at("quests"), touch("questClaim")] },
  // Monter un héros et dévorer s'ouvrent avec les troupes (ADR 0135, 0139) : la fiche d'un héros.
  { id: "HeroGrowth", ui: ["heroGrowth"], steps: [at("heroTeam")] },
  { id: "AutoHarvest", ui: ["autoHarvest"], steps: [at("map"), touch("autoHarvest")] },
  {
    id: "Attack",
    ui: ["rivals", "raid"],
    steps: [at("rivals"), touch("rival"), touch("raidSend", "rival")],
  },
  { id: "Spy", ui: ["spy"], steps: [at("rivals"), touch("rival"), touch("spySend", "rival")] },
  {
    id: "Defend",
    ui: ["defense"],
    // La Paroi bâtie mène à la défense : son bandeau d'arrivée ouvre la fiche, qui la monte
    // (ADR 0125). Hors de la cellule, l'onglet Cellule y ramène.
    steps: [
      touch("slotWall", "cellTab"),
      touch("sheetAction", "arrivalBand", "slotWall", "cellTab"),
    ],
  },
  { id: "Night", ui: ["protections"], steps: [at("defense"), touch("nightSet")] },
  { id: "Report", ui: [], chapter: 5, steps: [at("reports")] },
  { id: "Ocean", ui: ["worldMap"], steps: [at("map"), touch("worldOpen", "cutBack")] },
  {
    id: "Deposit",
    ui: ["deposits"],
    steps: [at("map"), touch("deposit", "worldOpen"), touch("depositSend", "deposit")],
  },
  {
    id: "Migrate",
    ui: ["migration"],
    steps: [at("map"), touch("migrateOpen", "worldOpen", "cutBack")],
  },
  { id: "Calendar", ui: ["calendar"], steps: [at("calendar")] },
  { id: "Rank", ui: ["power", "ranking", "leagues"], steps: [at("ranking")] },
  { id: "Contest", ui: ["contest"], steps: [at("contest")] },
  { id: "Predator", ui: ["predators"], steps: [at("map"), touch("predator", "worldOpen")] },
  {
    id: "Evolve",
    ui: ["evolutions"],
    // Sans Plasmide, le refus le nomme : son lien ouvre la fiche, qui le bâtit (ADR 0104).
    steps: [at("researchCell"), touch("express", "sheetAction", "missingOrganelle", "evolution")],
  },
  { id: "Genes", ui: ["genome"], steps: [at("researchGenes")] },
  {
    id: "RankTwo",
    ui: ["rank2Troops"],
    // Le niveau se recherche au Réticulum (lot 3) : sans ses organites, le refus du bloc des
    // niveaux les nomme, chacun en lien vers sa fiche, qui le monte ; puis le bouton s'allume.
    // Pas le refus de la fiche d'un pouvoir, juste au-dessus : son propre repère.
    steps: [at("researchTroops"), touch("rankResearch", "sheetAction", "rankMissing")],
  },
  { id: "Companion", ui: ["companion"], steps: [at("researchCompanion")] },
  {
    id: "Drill",
    ui: ["militaryResearch"],
    // Sans Réticulum, même chemin : le refus, la fiche, le chantier (ADR 0104).
    steps: [at("researchTroops"), touch("drillBuy", "sheetAction", "missingOrganelle", "drill")],
  },
  { id: "Events", ui: ["zoneEvents"], steps: [at("events")] },
  { id: "Banner", ui: ["alliances"], steps: [at("allianceTechs"), touch("donate")] },
  { id: "HelpAlly", ui: [], chapter: 9, steps: [at("allianceHelp"), touch("allianceHelp")] },
  { id: "Gazette", ui: ["gazette"], steps: [at("gazette")] },
  // Les rangs suivants se recherchent au même endroit, un à la fois : le tuto y mène.
  { id: "RankThree", ui: ["higherRanks"], steps: [at("researchTroops")] },
  { id: "Species", ui: ["speciesSheet"], steps: [at("species")] },
  { id: "Crisis", ui: ["crisis"], steps: [touch("crisis", "alerts")] },
  { id: "Apex", ui: ["apexRace"], steps: [at("apex")] },
  { id: "Museum", ui: ["museum"], steps: [at("museum")] },
]);

/** Le chapitre d'un tuto : le palier du premier élément qu'il apprend. */
export function tutorialChapter(tutorial: Tutorial): number {
  if (tutorial.chapter !== undefined) return tutorial.chapter;
  return Math.min(...tutorial.ui.map(elementTier));
}

/**
 * Le jour où un chapitre s'ouvre, s'il s'ouvre à date fixe ; `null` s'il s'ouvre en jouant. Un
 * palier sans date ni condition vient avec celui d'avant (la terre ferme, ADR 0104, décision 2A).
 */
export function chapterDay(chapter: number): number | null {
  const unlock = UNLOCKS.find((entry) => entry.tier === chapter);
  if (unlock === undefined || unlock.condition !== null) return null;
  return unlock.minDay ?? (chapter > 0 ? chapterDay(chapter - 1) : null);
}

/** Les chiffres que citent les textes des tutos, `{harvests}` par exemple : jamais écrits en dur. */
export const TUTORIAL_VALUES: Readonly<Record<string, number>> = {
  harvests: firstHarvests,
  energyMax: BALANCE.energy.max,
  energyMinutes: Math.round(BALANCE.energy.regenSeconds / 60),
  nightHours: BALANCE.rivals.night.hours,
  lineageGenes: BALANCE.genes.lineageGenes,
  adaptedGenes: BALANCE.crisis.adaptedGenes,
  seasonDays: SEASON_DAYS,
  apexLevel: BALANCE.apex.allBuildingsLevel,
};

/** Les gestes comptés pour chaque tuto (règle C-17) : commencé, fini, passé. */
export const TUTORIAL_GESTURES = TUTORIAL_IDS.flatMap(
  (id) => [`tutoGo${id}`, `tutoOk${id}`, `tutoNo${id}`] as const,
);
/**
 * Les gestes qui disent comment un tuto s'est passé : l'étape où l'on a passé ; le temps du
 * début du tuto au premier geste (5 s, 15 s, 60 s, plus) ; le temps passé sur « À savoir »
 * (moins de 3 s, 3 à 10 s, plus) ; une récompense reçue (ADR 0070) ; l'écran qui a défilé tout
 * seul jusqu'à l'élément montré, hors de vue (ADR 0092).
 */
export const TUTORIAL_TIMING_GESTURES = [
  "tutoNoStepOne",
  "tutoNoStepTwo",
  "tutoNoStepThree",
  "tutoNoStepMore",
  "tutoFirstFast",
  "tutoFirstSoon",
  "tutoFirstSlow",
  "tutoFirstLate",
  "knowQuick",
  "knowCalm",
  "knowLong",
  "tutoReward",
  "tutoScrolled",
] as const;

/**
 * Le compteur de chaque ressource : la récompense d'un tuto ne donne une ressource qu'à partir
 * du chapitre où son compteur s'ouvre (règle F-03, ADR 0070).
 */
export const TUTORIAL_REWARD_COUNTERS: Readonly<Record<ResourceId, UiElementId>> = {
  sugar: "sugarCounter",
  bricks: "bricksCounter",
  proteins: "hunt",
};

/**
 * La récompense entière d'un tuto (ADR 0070) : la moitié d'un coffre de quête normal, sans son
 * énergie. Elle suit les coffres quand on les règle.
 */
export const TUTORIAL_REWARD: Readonly<Record<ResourceId, number>> = {
  sugar: Math.floor(BALANCE.chests.normal.sugar / 2),
  bricks: Math.floor(BALANCE.chests.normal.bricks / 2),
  proteins: Math.floor(BALANCE.chests.normal.proteins / 2),
};

/**
 * La récompense d'un tuto est entière à partir du chapitre où s'ouvrent les quêtes du jour (un
 * `TUTORIAL_REWARD`) ; avant, elle est divisée par `TUTORIAL_REWARD_STEP` pour chaque chapitre
 * qui manque. Le premier tuto rapporte ainsi quelques ATP, pas de quoi sauter une étape
 * (ADR 0070).
 */
export const TUTORIAL_REWARD_FULL_AT: UiElementId = "dailyQuests";

/** Ce qui divise la récompense d'un tuto pour chaque chapitre avant `TUTORIAL_REWARD_FULL_AT`. */
export const TUTORIAL_REWARD_STEP = 2;
