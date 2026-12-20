/**
 * Des morceaux de la sauvegarde, écrits et relus à part de `player.ts` : la case propre et le
 * déplacement en cours (R-141, version 12 de l'état), les coffres et les tutos récompensés, le
 * bouclier de nuit, le pigment de la cellule, la sortie des eaux, les cellules filles venues après
 * les premières, le cliché de la dernière présence, les rangs des cellules filles.
 * Comme pour tout le reste, une forme inattendue est refusée (règle B-20).
 */
import {
  BALANCE,
  EVOLUTION_IDS,
  ORGANELLE_IDS,
  PIGMENT_IDS,
  RESOURCE_IDS,
  REWARD_CHEST_KINDS,
  TROOP_IDS,
  TUTORIAL_IDS,
  UNDO_TARGETS,
} from "@o27/data";
import type { EvolutionId, PigmentId, TroopId, TutorialId, UndoTarget } from "@o27/data";
import { PATH_TROOPS } from "./paths";
import { readTrainingQueue, writeTrainingQueue } from "./save-births";
import { readIncoming, writeIncoming } from "./save-incoming";
import { readPresenceOrganelles } from "./save-organelles";
import { readHeroes, writeHeroes } from "./save-heroes";
import { readRanks, writeRanks } from "./save-ranks";
import { hasHeroShape } from "./save-version";
import type {
  CellMove,
  OceanCell,
  PlayerState,
  Presence,
  Research,
  RewardChest,
  UndoWindow,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Une coordonnée de case : un entier, dans les bornes de l'ordre de déplacement. */
function isCoord(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 999;
}

function writeChests(chests: readonly RewardChest[]): readonly RewardChest[] {
  return chests.map((chest) => ({
    kind: chest.kind,
    at: chest.at,
    level: chest.level,
    sugar: chest.sugar,
    bricks: chest.bricks,
    proteins: chest.proteins,
    energy: chest.energy,
    boosts: chest.boosts,
  }));
}

function readChests(value: unknown): RewardChest[] {
  if (!Array.isArray(value)) throw new TypeError("sauvegarde invalide : coffres");
  return value.map((entry: unknown) => {
    if (!isRecord(entry)) throw new TypeError("sauvegarde invalide : coffre");
    const kind = REWARD_CHEST_KINDS.find((id) => id === entry.kind);
    const { at, level, sugar, bricks, proteins, energy, boosts } = entry;
    if (
      kind === undefined ||
      !isCount(at) ||
      !isCount(level) ||
      !isCount(sugar) ||
      !isCount(bricks) ||
      !isCount(proteins) ||
      !isCount(energy) ||
      !isCount(boosts)
    ) {
      throw new TypeError("sauvegarde invalide : coffre");
    }
    return { kind, at, level, sugar, bricks, proteins, energy, boosts };
  });
}

/**
 * Les champs facultatifs venus après coup : les coffres, les tutos récompensés, le pigment, les
 * ennemis déjà pillés, le lancement encore annulable, la file des naissances, l'attaque annoncée.
 */
type Extras = Pick<
  PlayerState,
  | "chests"
  | "tutorialRewards"
  | "pigment"
  | "beatenRivals"
  | "undo"
  | "presence"
  | "trainingQueue"
  | "incoming"
  | "troopRank"
  | "rankResearch"
  | "heroes"
>;

/**
 * La liste des tutos récompensés n'est écrite que si elle n'est pas vide, et le pigment qu'une fois
 * choisi : une partie qui n'a ni l'un ni l'autre s'écrit comme avant (les sauvegardes figées se
 * relisent à l'identique).
 */
export function writeExtras(state: PlayerState): Partial<Extras> {
  const chests = writeChests(state.chests);
  const tutorials = state.tutorialRewards;
  return {
    chests,
    ...(tutorials.length === 0 ? {} : { tutorialRewards: [...tutorials] }),
    ...(state.pigment === null ? {} : { pigment: state.pigment }),
    ...(state.beatenRivals.length === 0 ? {} : { beatenRivals: [...state.beatenRivals] }),
    ...(state.undo === null ? {} : { undo: { ...state.undo, paid: { ...state.undo.paid } } }),
    ...(state.presence === null ? {} : { presence: writePresence(state.presence) }),
    ...writeTrainingQueue(state),
    ...writeIncoming(state),
    ...writeRanks(state),
    ...writeHeroes(state),
  };
}

function readTutorials(value: unknown): TutorialId[] {
  if (!Array.isArray(value)) throw new TypeError("sauvegarde invalide : tutos");
  return value.map((entry: unknown) => {
    const id = TUTORIAL_IDS.find((known) => known === entry);
    if (id === undefined) throw new TypeError("sauvegarde invalide : tuto");
    return id;
  });
}

/**
 * Une sauvegarde d'avant les coffres ou les récompenses de tutos n'en a simplement aucun : la
 * liste des tutos n'existe qu'à partir de la version 14 de l'état (ADR 0070).
 */
export function readExtras(raw: Readonly<Record<string, unknown>>): Extras {
  const tutorials = typeof raw.version === "number" && raw.version >= 14;
  return {
    chests: raw.chests === undefined ? [] : readChests(raw.chests),
    tutorialRewards:
      tutorials && raw.tutorialRewards !== undefined ? readTutorials(raw.tutorialRewards) : [],
    pigment: readPigment(raw),
    beatenRivals: readBeaten(raw),
    undo: readUndo(raw),
    presence: readPresence(raw),
    trainingQueue: readTrainingQueue(raw),
    incoming: readIncoming(raw),
    ...readRanks(raw),
    ...readHeroes(raw),
  };
}

type Night = Pick<PlayerState, "nightStart" | "nightOffUntil" | "nightReadyAt">;

/** Le bouclier de nuit ; une sauvegarde d'avant le mode absent n'en a jamais réglé. */
export function readNight(raw: Readonly<Record<string, unknown>>): Night {
  return {
    nightStart: isCount(raw.nightStart) && raw.nightStart < 1440 ? raw.nightStart : null,
    nightOffUntil: isCount(raw.nightOffUntil) ? raw.nightOffUntil : 0,
    nightReadyAt: isCount(raw.nightReadyAt) ? raw.nightReadyAt : 0,
  };
}

type Where = Pick<PlayerState, "place" | "move">;

export function writeWhere(state: PlayerState): Where {
  const { place, move } = state;
  return {
    place: place === null ? null : { x: place.x, y: place.y },
    move:
      move === null
        ? null
        : { x: move.x, y: move.y, startsAt: move.startsAt, arrivesAt: move.arrivesAt },
  };
}

function readCell(value: unknown): OceanCell | null {
  if (value === null) return null;
  if (!isRecord(value) || !isCoord(value.x) || !isCoord(value.y)) {
    throw new TypeError("sauvegarde invalide : case");
  }
  return { x: value.x, y: value.y };
}

function readMove(value: unknown): CellMove | null {
  if (value === null) return null;
  const cell = readCell(value);
  if (cell === null || !isRecord(value)) throw new TypeError("sauvegarde invalide : trajet");
  const { startsAt, arrivesAt } = value;
  if (!isCount(startsAt) || !isCount(arrivesAt) || arrivesAt < startsAt) {
    throw new TypeError("sauvegarde invalide : trajet");
  }
  return { ...cell, startsAt, arrivesAt };
}

/**
 * La case propre et le trajet en cours. Avant la version 12, aucun déplacement n'existait :
 * la cellule est à la case habituelle de sa place, rien n'est en route.
 */
export function readWhere(raw: Readonly<Record<string, unknown>>, version: number): Where {
  if (version < 12) return { place: null, move: null };
  return { place: readCell(raw.place), move: readMove(raw.move) };
}

/**
 * Avant la version 19 de l'état, aucun ennemi n'est encore compté comme pillé (ADR 0080). La
 * liste est rangée, sans doublon.
 */
function readBeaten(raw: Readonly<Record<string, unknown>>): string[] {
  const counted = typeof raw.version === "number" && raw.version >= 19;
  if (!counted || raw.beatenRivals === undefined) return [];
  const list: unknown = raw.beatenRivals;
  if (
    !Array.isArray(list) ||
    !list.every((id): id is string => typeof id === "string" && id !== "")
  ) {
    throw new TypeError("sauvegarde invalide : ennemis pillés");
  }
  const sorted = [...new Set(list)].sort();
  if (sorted.length !== list.length || sorted.some((id, index) => id !== list[index])) {
    throw new TypeError("sauvegarde invalide : ennemis pillés");
  }
  return sorted;
}

/** Ce que chaque sorte de lancement peut nommer : un organite, une évolution, une troupe. */
const UNDO_NAMES: Readonly<Record<UndoTarget, readonly string[]>> = {
  construction: ORGANELLE_IDS,
  research: EVOLUTION_IDS,
  training: TROOP_IDS,
};

/** Avant la version 20 de l'état, rien n'est annulable (QV-12) ; absent : rien non plus. */
function readUndo(raw: Readonly<Record<string, unknown>>): UndoWindow | null {
  const known = typeof raw.version === "number" && raw.version >= 20;
  if (!known || raw.undo === undefined || raw.undo === null) return null;
  const value: unknown = raw.undo;
  if (!isRecord(value) || !isRecord(value.paid))
    throw new TypeError("sauvegarde invalide : annuler");
  const target = UNDO_TARGETS.find((id) => id === value.target);
  const { what, level, until, paid } = value;
  if (
    target === undefined ||
    typeof what !== "string" ||
    !UNDO_NAMES[target].includes(what) ||
    !isCount(level) ||
    level < 1 ||
    !isCount(until) ||
    !RESOURCE_IDS.every((id) => isCount(paid[id]))
  ) {
    throw new TypeError("sauvegarde invalide : annuler");
  }
  const amount = (id: (typeof RESOURCE_IDS)[number]): number => (isCount(paid[id]) ? paid[id] : 0);
  return {
    target,
    what,
    level,
    until,
    paid: { sugar: amount("sugar"), bricks: amount("bricks"), proteins: amount("proteins") },
  };
}

/** Le cliché de présence, ses ressources et ses organites toujours dans le même ordre. */
function writePresence(presence: Presence): Presence {
  return {
    at: presence.at,
    resources: pickCounts(RESOURCE_IDS, presence.resources),
    organelles: pickCounts(ORGANELLE_IDS, presence.organelles),
    tier: presence.tier,
  };
}

function pickCounts<K extends string>(
  keys: readonly K[],
  from: Readonly<Record<K, number>>,
): Record<K, number> {
  return Object.fromEntries(keys.map((key) => [key, from[key]])) as Record<K, number>;
}

function readCountsOf<K extends string>(keys: readonly K[], value: unknown): Record<K, number> {
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : présence");
  return Object.fromEntries(
    keys.map((key) => {
      const amount = value[key];
      if (!isCount(amount)) throw new TypeError("sauvegarde invalide : présence");
      return [key, amount];
    }),
  ) as Record<K, number>;
}

/** Avant la version 21 de l'état, le joueur n'a jamais été vu : aucun cliché. */
function readPresence(raw: Readonly<Record<string, unknown>>): Presence | null {
  const version = typeof raw.version === "number" ? raw.version : 0;
  const known = version >= 21;
  if (!known || raw.presence === undefined || raw.presence === null) return null;
  const value: unknown = raw.presence;
  if (!isRecord(value) || !isCount(value.at) || !isCount(value.tier)) {
    throw new TypeError("sauvegarde invalide : présence");
  }
  return {
    at: value.at,
    resources: readCountsOf(RESOURCE_IDS, value.resources),
    organelles: readPresenceOrganelles(value.organelles, version, isCount(raw.tier) ? raw.tier : 0),
    tier: value.tier,
  };
}

/** Avant la version 15 de l'état, aucun pigment choisi : la teinte vient de la graine (ADR 0075). */
function readPigment(raw: Readonly<Record<string, unknown>>): PigmentId | null {
  const chosen = typeof raw.version === "number" && raw.version >= 15;
  // Une partie écrite telle quelle (sans `serializeState`) peut dire `null` : aucun pigment.
  if (!chosen || raw.pigment === undefined || raw.pigment === null) return null;
  const pigment: PigmentId | undefined = PIGMENT_IDS.find((known) => known === raw.pigment);
  if (pigment === undefined) throw new TypeError("sauvegarde invalide : pigment");
  return pigment;
}

/**
 * Les cellules filles venues après celles de rang 1 (de rang 2 et plus, et celles des branches) :
 * une sauvegarde plus ancienne n'en a simplement aucune. Une troupe de branche à zéro n'est
 * jamais écrite (`save-paths.ts`).
 */
export const LATER_TROOPS: readonly TroopId[] = TROOP_IDS.filter(
  (id) => BALANCE.troops[id].family !== null || PATH_TROOPS.includes(id),
);

/**
 * Les trois recherches qui renforcent les héros (version 30 de l'état, propriétaire, 19/12/2026) :
 * une sauvegarde plus ancienne ne les a pas, elles y valent 0.
 */
const HERO_EVOLUTIONS: readonly EvolutionId[] = ["ferocity", "rampart", "current"];

/** Les niveaux des évolutions ; avant elles (version 9), rien d'exprimé. */
function readLevels(raw: Record<string, unknown>, version: number): Record<EvolutionId, number> {
  const levels = Object.fromEntries(EVOLUTION_IDS.map((id) => [id, 0])) as Record<
    EvolutionId,
    number
  >;
  if (version < 9) return levels;
  const value = raw.evolutions;
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : évolutions");
  for (const id of EVOLUTION_IDS) {
    const entry = value[id];
    if (entry === undefined && !hasHeroShape(version, 30) && HERO_EVOLUTIONS.includes(id)) continue;
    if (!isCount(entry)) throw new TypeError(`sauvegarde invalide : ${id}`);
    levels[id] = entry;
  }
  return levels;
}

function readResearch(value: unknown): Research | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : recherche");
  const evolution = EVOLUTION_IDS.find((id) => id === value.evolution);
  const { toLevel, endsAt } = value;
  if (evolution === undefined || !isCount(toLevel) || toLevel < 1 || !isCount(endsAt)) {
    throw new TypeError("sauvegarde invalide : recherche");
  }
  return { evolution, toLevel, endsAt };
}

/**
 * Les évolutions exprimées et celle en cours ; avant elles (version 9), rien. Avant la version 30,
 * et dans la version 31 écrite à côté (ADR 0146), les trois recherches des héros n'existaient pas :
 * elles valent 0.
 */
export function readEvolutions(
  raw: Record<string, unknown>,
  version: number,
): Pick<PlayerState, "evolutions" | "research"> {
  return {
    evolutions: readLevels(raw, version),
    research: version < 9 ? null : readResearch(raw.research),
  };
}

/** La zone de l'océan ; avant l'océan (version 6), le joueur est dans les abysses. */
export function readZone(raw: Readonly<Record<string, unknown>>, version: number): number {
  const zone = raw.zone;
  return version < 6 || !isCount(zone) ? 0 : Math.min(zone, BALANCE.ocean.zones.length - 1);
}

/** La sortie des eaux en cours ; une sauvegarde d'avant la course n'en a aucune. */
export function readApex(value: unknown): PlayerState["apex"] {
  return isRecord(value) && isCount(value.endsAt) && isCount(value.place)
    ? { endsAt: value.endsAt, place: value.place }
    : null;
}

/** Des instants rangés par clé : deux états égaux s'écrivent toujours de la même façon. */
export function sortedByKey(times: Readonly<Record<string, number>>): Record<string, number> {
  return Object.fromEntries(
    Object.keys(times)
      .sort()
      .map((id) => [id, times[id] ?? 0]),
  );
}
