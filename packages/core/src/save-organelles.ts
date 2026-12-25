import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { contestTheme } from "./contest";
import { playerScore } from "./power";
import { isCount, isRecord } from "./save-guards";
import { levelCost, levelDuration, topLevel } from "./stats";
import type { Construction, PlayerState } from "./types";
import { seasonEndsAt } from "./unlock";

/** Un prix payé, en millionièmes : le sucre et les briques d'un chantier. */
interface Price {
  readonly sugar: number;
  readonly bricks: number;
}

/** Les bâtiments venus avec la version 24 de l'état. */
export const LATER_BUILDINGS: readonly OrganelleId[] = [
  "plasmid",
  "reticulum",
  "symbiosome",
  "junctions",
];

const FIRST_VERSION_WITH_BUILDINGS = 24;
const FIRST_VERSION_WITH_SPLICEOSOME = 42;
const JUNCTIONS: OrganelleId = "junctions";

const FORMER_TIERS: Partial<Readonly<Record<OrganelleId, number>>> = {
  symbiosome: 8,
  reticulum: 8,
};

/** Les organites absents d'une sauvegarde de cette version, qui y valent alors 0. */
function absentBefore(version: number): readonly OrganelleId[] {
  return [
    ...(version < 3 ? (["nursery", "wall"] as const) : version < 5 ? (["wall"] as const) : []),
    ...(version < 9 ? (["golgi", "nucleus", "lysosome"] as const) : []),
    // Les Récepteurs sont venus après la version 11 : une sauvegarde peut ne pas les avoir.
    "receptor",
  ];
}

/** Ce qu'une partie d'avant la version 24 reçoit d'un bâtiment nouveau, d'après son palier. */
export function migratedLevel(organelle: OrganelleId, tier: number): number {
  if (organelle === JUNCTIONS) return 0;
  const opensAt = FORMER_TIERS[organelle] ?? BALANCE.organelles[organelle].tier;
  return tier >= opensAt ? 1 : 0;
}

function readLevels(
  value: unknown,
  version: number,
  tier: number,
  absent: readonly OrganelleId[],
): Record<OrganelleId, number> {
  if (!isRecord(value)) throw new TypeError("sauvegarde invalide : organites");
  const level = (id: OrganelleId): number => {
    if (version < FIRST_VERSION_WITH_BUILDINGS && LATER_BUILDINGS.includes(id)) {
      return migratedLevel(id, tier);
    }
    if (version < FIRST_VERSION_WITH_SPLICEOSOME && id === "spliceosome") return 0;
    const entry = value[id];
    if (entry === undefined && absent.includes(id)) return 0;
    if (!isCount(entry)) throw new TypeError(`sauvegarde invalide : ${id}`);
    return entry;
  };
  return Object.fromEntries(ORGANELLE_IDS.map((id) => [id, level(id)])) as Record<
    OrganelleId,
    number
  >;
}

/**
 * Les organites d'une partie. Une partie d'avant le Noyau « hôtel de ville » reçoit son Noyau,
 * au niveau 1.
 */
export function readOrganelles(
  value: unknown,
  version: number,
  tier: number,
): Record<OrganelleId, number> {
  const levels = readLevels(value, version, tier, absentBefore(version));
  return levels.nucleus >= 1 ? levels : { ...levels, nucleus: 1 };
}

/**
 * Les organites du cliché de présence (version 21 et après). Les bâtiments nouveaux y prennent
 * le niveau que la partie reçoit (`tier` est celui de la partie) : le bilan d'absence ne les
 * raconte pas comme bâtis pendant l'absence.
 */
export function readPresenceOrganelles(
  value: unknown,
  version: number,
  tier: number,
): Record<OrganelleId, number> {
  return readLevels(value, version, tier, []);
}

/** La première version de l'état sans l'Emballeur ni l'Estomac (ADR 0136). */
const FIRST_VERSION_WITHOUT_RETIRED = 28;
const FIRST_RETIRED: readonly OrganelleId[] = ["golgi", "lysosome"];
const FIRST_VERSION_WITHOUT_JUNCTIONS = 41;

const FIRST_VERSION_WITH_HOUSE = 35;

function isRetired(id: string): boolean {
  return FIRST_RETIRED.some((retired) => retired === id);
}

function withoutRetiredLevels(
  levels: Readonly<Record<OrganelleId, number>>,
): Record<OrganelleId, number> {
  const kept = { ...levels };
  for (const id of FIRST_RETIRED) kept[id] = 0;
  return kept;
}

/**
 * Ce qu'avait coûté le chantier en cours : le prix noté par la fenêtre d'annulation s'il est le
 * sien, sinon son prix recalculé. Le niveau est borné au plus haut possible : une partie abîmée
 * ne fait pas tourner le calcul sans fin (règle B-31).
 */
function constructionPaid(state: PlayerState, construction: Construction): Price {
  const undo = state.undo;
  if (
    undo?.target === "construction" &&
    undo.what === construction.organelle &&
    undo.level === construction.toLevel
  ) {
    return undo.paid;
  }
  const level = Math.min(construction.toLevel, topLevel(construction.organelle));
  return levelCost(state, construction.organelle, level);
}

interface Works {
  readonly organelle: string;
  readonly toLevel: number;
}

interface Change {
  readonly dropped: (works: Works) => boolean;
  readonly levels: (
    levels: Readonly<Record<OrganelleId, number>>,
  ) => Readonly<Record<OrganelleId, number>>;
  readonly built?: Price;
}

function sumOf(paid: readonly Price[]): Price {
  return {
    sugar: paid.reduce((sum, entry) => sum + entry.sugar, 0),
    bricks: paid.reduce((sum, entry) => sum + entry.bricks, 0),
  };
}

function refund(state: PlayerState, { dropped, built }: Change): Price {
  const paid = state.buildQueue.filter(dropped).map((entry) => entry.paid);
  const current = state.construction;
  if (current !== null && dropped(current)) paid.push(constructionPaid(state, current));
  return sumOf(built === undefined ? paid : [...paid, built]);
}

function levelsPaid(state: PlayerState, organelle: OrganelleId): Price {
  const built = Math.min(state.organelles[organelle], topLevel(organelle));
  return sumOf(Array.from({ length: built }, (_, index) => levelCost(state, organelle, index + 1)));
}

/**
 * Sans chantier en cours, le premier de la file démarre. Le moteur ne fait démarrer le suivant
 * qu'à la fin d'un chantier (`startNext`, advance.ts) : une file sans chantier en cours
 * resterait bloquée.
 */
function startQueued(state: PlayerState): PlayerState {
  const [next, ...rest] = state.buildQueue;
  if (state.construction !== null || next === undefined) return state;
  const endsAt = state.now + levelDuration(state, next.organelle, next.toLevel);
  return {
    ...state,
    buildQueue: rest,
    construction: { organelle: next.organelle, toLevel: next.toLevel, endsAt, helped: false },
  };
}

/** Une réserve et ce qui y est rendu, sans dépasser un entier sûr (règle B-31). */
function withRefund(
  resources: Readonly<Record<ResourceId, number>>,
  back: Price,
): Record<ResourceId, number> {
  const add = (amount: number, more: number) => Math.min(Number.MAX_SAFE_INTEGER, amount + more);
  return {
    ...resources,
    sugar: add(resources.sugar, back.sugar),
    bricks: add(resources.bricks, back.bricks),
  };
}

/** Le concours de la semaine garde la progression du joueur : sa base baisse d'autant (≥ 0). */
function keptContest(before: PlayerState, after: PlayerState): PlayerState["contest"] {
  const contest = before.contest;
  if (contest === null) return null;
  const theme = contestTheme(contest.week);
  const lost = playerScore(before, theme) - playerScore(after, theme);
  return { ...contest, base: Math.max(0, contest.base - lost) };
}

/**
 * L'Emballeur et l'Estomac, retirés du jeu (ADR 0135, partie 6), quittent une partie d'avant la
 * version 28 (ADR 0136, accord du propriétaire : « efface ») : leurs niveaux passent à 0, cliché
 * de présence compris ; ce qui les visait au chantier et dans la file en est retiré et rendu en
 * entier, comme au retrait d'un chantier de la file (`unqueue`), sans dépasser un entier sûr.
 * Le cliché de présence reçoit le même remboursement : le bilan du retour ne le compte pas comme
 * gagné pendant l'absence.
 * Rien d'autre ne change. Une partie de la version 28 ou plus récente n'est jamais retouchée :
 * l'effacement ne se fait qu'une fois.
 */
export function withoutRetired(version: number, state: PlayerState): PlayerState {
  if (version >= FIRST_VERSION_WITHOUT_RETIRED) return state;
  return changed(state, {
    dropped: (works) => isRetired(works.organelle),
    levels: withoutRetiredLevels,
  });
}

function withHeroHouse(version: number, state: PlayerState): PlayerState {
  const closed = state.now >= seasonEndsAt(state);
  if (version >= FIRST_VERSION_WITH_HOUSE || closed || state.organelles.symbiosome >= 1) {
    return state;
  }
  return changed(state, {
    dropped: (works) => works.organelle === "symbiosome" && works.toLevel <= 1,
    levels: (levels) => ({ ...levels, symbiosome: Math.max(1, levels.symbiosome) }),
  });
}

function withoutJunctions(version: number, state: PlayerState): PlayerState {
  const closed = state.now >= seasonEndsAt(state);
  if (version >= FIRST_VERSION_WITHOUT_JUNCTIONS || closed) return state;
  const planned = [state.construction, ...state.buildQueue].some(
    (works) => works?.organelle === JUNCTIONS,
  );
  if (state.organelles[JUNCTIONS] === 0 && !planned) return state;
  return changed(state, {
    dropped: (works) => works.organelle === JUNCTIONS,
    levels: (levels) => ({ ...levels, [JUNCTIONS]: 0 }),
    built: levelsPaid(state, JUNCTIONS),
  });
}

export function migratedOrganelles(version: number, state: PlayerState): PlayerState {
  const kept = withoutJunctions(version, withHeroHouse(version, withoutRetired(version, state)));
  return kept === state ? state : startQueued(kept);
}

function changed(state: PlayerState, change: Change): PlayerState {
  const { dropped, levels } = change;
  const back = refund(state, change);
  const current = state.construction;
  const undo = state.undo;
  const cleared: PlayerState = {
    ...state,
    organelles: levels(state.organelles),
    presence:
      state.presence === null
        ? null
        : {
            ...state.presence,
            resources: withRefund(state.presence.resources, back),
            organelles: levels(state.presence.organelles),
          },
    resources: withRefund(state.resources, back),
    construction: current !== null && dropped(current) ? null : current,
    buildQueue: state.buildQueue.filter((entry) => !dropped(entry)),
    undo:
      undo?.target === "construction" && dropped({ organelle: undo.what, toLevel: undo.level })
        ? null
        : undo,
  };
  return { ...cleared, contest: keptContest(state, cleared) };
}
