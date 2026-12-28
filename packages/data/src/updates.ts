/**
 * Les notes de mise à jour (ADR 0100, point 8) : la trace écrite de ce qui arrive dans le jeu,
 * datée, de la plus récente à la plus ancienne. Le texte de chacune est la clé `update.<id>`, en
 * français et en anglais. Une note dit ce que le joueur voit changer, jamais comment il a été fait.
 * `shows` est l'élément de la table de déblocage dont elle parle : tant qu'il est fermé, la note
 * n'existe pas pour le joueur (règle n° 1, règle F-03).
 *
 * Une note qui présente un organite porte `organelle` : son texte dit `{organelle}`, que l'écran
 * remplace par le nom de l'organite dans le mode de mots du joueur (G-34). Son `shows` est un
 * élément du palier où l'organite s'ouvre, jamais d'avant.
 */
import { z } from "zod/mini";
import { ORGANELLE_IDS, UI_ELEMENT_IDS } from "./ids";

const UPDATE_IDS = [
  "firstStrike",
  "brightGuide",
  "questTrip",
  "evolutionChain",
  "specimens",
  "chosenName",
  "friendAsk",
  "quickFinish",
  "friendsTab",
  "spliceosomeArrives",
  "alliedHelp",
  "strongerSooner",
  "bigTroop",
  "readyBirths",
  "levelButton",
  "levelGains",
  "ownPortrait",
  "accountTabs",
  "cuirassOutline",
  "rivalPortraits",
  "rivalSheet",
  "trueHome",
  "exposedCell",
  "clearGifts",
  "freePlaces",
  "wideWater",
  "queueRow",
  "swimmingCells",
  "questChest",
  "chestList",
  "goldDot",
  "heroPurse",
  "heroStrip",
  "huntHero",
  "oceanAbove",
  "threeMarches",
  "quickParty",
  "humanGuard",
  "heroFights",
  "heroHumans",
  "heroGiant",
  "heroStars",
  "heroMeal",
  "heroHome",
  "wildPredators",
  "chestParty",
  "battleReport",
  "earlyQueue",
  "genesPage",
  "sparedCells",
  "lossCuts",
  "evolutionPrice",
  "clearTabs",
  "apexLand",
  "genesGrid",
  "apexAllLevels",
  "troopLook",
  "nucleusRotation",
  "rankResearch",
  "plasmidArrives",
  "reticulumArrives",
  "missingPath",
  "birthUpkeep",
  "stillMotion",
  "shorterTexts",
  "birthQueue",
  "hoursTimer",
  "foldHelp",
  "settingsHome",
  "harvestNeed",
  "storeCap",
  "chestFlight",
  "returnFights",
  "vesicles",
  "pinchZoom",
  "undoLaunch",
  "mapLayers",
  "notifications",
] as const;
export type UpdateId = (typeof UPDATE_IDS)[number];

/** Un jour réel, écrit `AAAA-MM-JJ`. */
const DaySchema = z.iso.date();

export const UpdatesSchema = z
  .array(
    z.strictObject({
      id: z.enum(UPDATE_IDS),
      date: DaySchema,
      shows: z.enum(UI_ELEMENT_IDS),
      organelle: z.optional(z.enum(ORGANELLE_IDS)),
    }),
  )
  .check(
    z.refine((notes) => new Set(notes.map((note) => note.id)).size === notes.length, {
      message: "deux notes ont le même nom",
    }),
    z.refine(
      (notes) => notes.every((note, index) => note.date <= (notes[index - 1]?.date ?? note.date)),
      {
        message: "les notes vont de la plus récente à la plus ancienne",
      },
    ),
  );
export type Update = z.infer<typeof UpdatesSchema>[number];

export const UPDATES: readonly Update[] = UpdatesSchema.parse([
  { id: "firstStrike", date: "2026-12-28", shows: "raid" },
  { id: "brightGuide", date: "2026-12-28", shows: "cell" },
  { id: "questTrip", date: "2026-12-28", shows: "dailyQuests" },
  { id: "evolutionChain", date: "2026-12-27", shows: "evolutions" },
  { id: "specimens", date: "2026-12-27", shows: "rivals" },
  { id: "chosenName", date: "2026-12-27", shows: "friends" },
  { id: "friendAsk", date: "2026-12-27", shows: "ranking" },
  { id: "quickFinish", date: "2026-12-27", shows: "evolutions" },
  { id: "friendsTab", date: "2026-12-26", shows: "friends" },
  { id: "spliceosomeArrives", date: "2026-12-26", shows: "rank2Troops", organelle: "spliceosome" },
  { id: "alliedHelp", date: "2026-12-26", shows: "alliances" },
  { id: "heroPurse", date: "2026-12-26", shows: "heroGrowth" },
  { id: "heroStrip", date: "2026-12-26", shows: "hunt" },
  { id: "strongerSooner", date: "2026-12-26", shows: "rank2Troops", organelle: "reticulum" },
  { id: "bigTroop", date: "2026-12-26", shows: "troops", organelle: "nursery" },
  { id: "readyBirths", date: "2026-12-26", shows: "troops" },
  { id: "levelButton", date: "2026-12-26", shows: "upgradeButton" },
  { id: "levelGains", date: "2026-12-26", shows: "upgradeButton" },
  { id: "ownPortrait", date: "2026-12-26", shows: "cell" },
  { id: "accountTabs", date: "2026-12-26", shows: "cell" },
  { id: "cuirassOutline", date: "2026-12-26", shows: "defense" },
  { id: "rivalPortraits", date: "2026-12-26", shows: "worldMap" },
  { id: "rivalSheet", date: "2026-12-26", shows: "ranking" },
  { id: "trueHome", date: "2026-12-26", shows: "worldMap" },
  { id: "exposedCell", date: "2026-12-26", shows: "worldMap" },
  { id: "clearGifts", date: "2026-12-26", shows: "alliances" },
  { id: "freePlaces", date: "2026-12-26", shows: "upgradeButton" },
  { id: "wideWater", date: "2026-12-26", shows: "cell" },
  { id: "queueRow", date: "2026-12-26", shows: "buildQueue" },
  { id: "swimmingCells", date: "2026-12-26", shows: "hunt" },
  { id: "questChest", date: "2026-12-26", shows: "dailyQuests" },
  { id: "chestList", date: "2026-12-26", shows: "heroes" },
  { id: "goldDot", date: "2026-12-26", shows: "heroes" },
  { id: "huntHero", date: "2026-12-26", shows: "rivals" },
  { id: "oceanAbove", date: "2026-12-24", shows: "worldMap" },
  { id: "threeMarches", date: "2026-12-24", shows: "map" },
  { id: "quickParty", date: "2026-12-24", shows: "hunt" },
  { id: "humanGuard", date: "2026-12-24", shows: "worldMap" },
  { id: "heroFights", date: "2026-12-24", shows: "heroGrowth" },
  { id: "heroHumans", date: "2026-12-24", shows: "worldMap" },
  { id: "heroGiant", date: "2026-12-24", shows: "zoneEvents" },
  { id: "heroStars", date: "2026-12-24", shows: "heroGrowth" },
  { id: "heroMeal", date: "2026-12-24", shows: "heroGrowth" },
  { id: "heroHome", date: "2026-12-24", shows: "upgradeButton", organelle: "symbiosome" },
  { id: "wildPredators", date: "2026-12-24", shows: "genome" },
  { id: "chestParty", date: "2026-12-24", shows: "heroes" },
  { id: "battleReport", date: "2026-12-24", shows: "rivals" },
  { id: "earlyQueue", date: "2026-12-24", shows: "buildQueue" },
  { id: "genesPage", date: "2026-12-24", shows: "mutationChoice" },
  { id: "sparedCells", date: "2026-12-24", shows: "genome" },
  { id: "lossCuts", date: "2026-12-24", shows: "hunt" },
  { id: "evolutionPrice", date: "2026-12-24", shows: "evolutions" },
  { id: "clearTabs", date: "2026-12-24", shows: "ranking" },
  // Ce que gagne un APEX (ADR 0115) : plus de coffre, des événements de terre plus riches.
  { id: "apexLand", date: "2026-12-15", shows: "apexRace" },
  // La grille des gènes (ADR 0112) : avec la rubrique Gènes de l’onglet Évoluer.
  { id: "genesGrid", date: "2026-12-15", shows: "mutationChoice" },
  // Le nouvel APEX (BP-04) : seulement pour qui a la course, au palier où elle existe.
  { id: "apexAllLevels", date: "2026-12-15", shows: "apexRace" },
  { id: "troopLook", date: "2026-12-14", shows: "troops" },
  { id: "nucleusRotation", date: "2026-12-14", shows: "upgradeButton", organelle: "nucleus" },
  { id: "rankResearch", date: "2026-12-14", shows: "rank2Troops", organelle: "reticulum" },
  { id: "plasmidArrives", date: "2026-12-14", shows: "hunt", organelle: "plasmid" },
  {
    id: "reticulumArrives",
    date: "2026-12-14",
    shows: "rank2Troops",
    organelle: "reticulum",
  },
  { id: "missingPath", date: "2026-12-14", shows: "evolutions" },
  { id: "birthUpkeep", date: "2026-12-14", shows: "troops" },
  { id: "stillMotion", date: "2026-12-14", shows: "cell" },
  { id: "shorterTexts", date: "2026-12-14", shows: "cell" },
  { id: "birthQueue", date: "2026-12-14", shows: "troops" },
  { id: "hoursTimer", date: "2026-12-14", shows: "constructionTimer" },
  { id: "foldHelp", date: "2026-12-14", shows: "evolutions" },
  { id: "settingsHome", date: "2026-12-14", shows: "cell" },
  { id: "harvestNeed", date: "2026-12-13", shows: "autoHarvest" },
  { id: "storeCap", date: "2026-12-13", shows: "sugarCounter" },
  { id: "chestFlight", date: "2026-12-13", shows: "dailyQuests" },
  { id: "returnFights", date: "2026-12-11", shows: "raid" },
  { id: "vesicles", date: "2026-12-11", shows: "cell" },
  { id: "pinchZoom", date: "2026-12-09", shows: "cell" },
  { id: "undoLaunch", date: "2026-12-08", shows: "buildSlots" },
  { id: "mapLayers", date: "2026-12-08", shows: "worldMap" },
  { id: "notifications", date: "2026-12-08", shows: "constructionTimer" },
]);

export { frUpdates } from "./i18n/fr/updates";
export type { UpdateTextKey } from "./i18n/fr/updates";
export { enUpdates } from "./i18n/en/updates";
export { enUpdatesScience, frUpdatesScience } from "./i18n/updates-science";
