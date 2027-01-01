import { BALANCE, HERO_IDS, PLACE_KINDS, PREY_KINDS, TROOP_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { findPredator } from "./predators";
import { heroOf, readBattle, writeBattle } from "./save-battle";
import { isCount, isRecord, readCounts } from "./save-guards";
import { LATER_TROOPS } from "./save-parts";
import { writeTroops } from "./save-paths";
import { withWholeInstants } from "./save-instants";
import { readRaidExtras, writeRaidExtras } from "./save-raid";
import { PLACE_ID } from "./save-reports";
import { sortieTarget } from "./sorties";
import type { Expedition, Hunt, Raid, Sortie } from "./types";

type Raw = Readonly<Record<string, unknown>>;

const TRIP = ["loot", "energy", "restMs", "startedAt", "returnsAt"] as const;
const PLANNED = ["plannedReturnsAt"] as const;
const HUNT = ["power", "proteins", "energy", "restMs"] as const;
const RAID = ["power", "sugar", "bricks", "proteins", "energy", "restMs"] as const;
const TIMES = ["startedAt", "arrivesAt", "resolveAt", "returnsAt"] as const;

function invalid(what: string): never {
  throw new TypeError(`sauvegarde invalide : ${what}`);
}

function targetOf(value: unknown, what: string): string {
  return typeof value === "string" && PLACE_ID.test(value) ? value : invalid(what);
}

function flag(value: unknown, what: string): boolean {
  return typeof value === "boolean" ? value : invalid(what);
}

function readLeader(value: Raw, what: string): { readonly leader?: HeroId } {
  if (value.leader === undefined) return {};
  const leader = HERO_IDS.find((id) => id === value.leader);
  return leader === undefined ? invalid(what) : { leader };
}

function readMarch(value: Raw, what: string): { readonly march?: number } {
  const { march } = value;
  if (march === undefined) return {};
  return isCount(march) && march < BALANCE.sorties.places ? { march } : invalid(what);
}

function readExpedition(value: Raw): Expedition {
  const what = "expédition";
  if (value.auto !== undefined && value.auto !== true) invalid(what);
  return {
    type: "expedition",
    place: targetOf(value.place, what),
    kind: PLACE_KINDS.find((id) => id === value.kind) ?? invalid(what),
    ...readCounts(TRIP, value, [], what),
    cancelled: flag(value.cancelled, what),
    ...(value.auto === true ? { auto: true } : {}),
    ...(value.plannedReturnsAt === undefined ? {} : readCounts(PLANNED, value, [], what)),
  };
}

function readGroup<K extends string>(group: Raw, what: string, counts: readonly K[]) {
  const value = withWholeInstants(group);
  if (!isRecord(value)) return invalid(what);
  const { outcome } = value;
  if (outcome !== null && !isRecord(outcome)) return invalid(what);
  return {
    kind: PREY_KINDS.find((id) => id === value.kind) ?? invalid(what),
    ...readCounts(counts, value, [], what),
    party: readCounts(TROOP_IDS, value.party, LATER_TROOPS, what),
    ...readCounts(TIMES, value, [], what),
    outcome:
      outcome === null
        ? null
        : {
            won: flag(outcome.won, what),
            struck: flag(outcome.struck, what),
            losses: readCounts(TROOP_IDS, outcome.losses, LATER_TROOPS, what),
          },
    cancelled: flag(value.cancelled, what),
    ...readLeader(value, what),
    ...readMarch(value, what),
  };
}

function formerTaming(value: Raw, worldSeed: unknown): Raw {
  const { taming, prey, startedAt } = value;
  if (!isCount(taming)) return value;
  const known = isCount(worldSeed) && typeof prey === "string" && isCount(startedAt);
  const predator = known ? findPredator(worldSeed, prey, startedAt) : null;
  return { ...value, proteins: predator?.proteins ?? 0 };
}

function readHunt(former: Raw, worldSeed: unknown): Hunt {
  const what = "chasse";
  const value = formerTaming(former, worldSeed);
  return {
    type: "hunt",
    prey: targetOf(value.prey, what),
    ...readGroup(value, what, HUNT),
    ...heroOf(value.hero, () => invalid(what)),
  };
}

function readRaid(value: Raw): Raid {
  const what = "attaque";
  const group = readGroup(value, what, RAID);
  const battle = isRecord(value.outcome) ? value.outcome.battle : undefined;
  return {
    type: "raid",
    rival: targetOf(value.rival, what),
    ...group,
    ...(group.outcome === null || battle === undefined
      ? {}
      : { outcome: { ...group.outcome, battle: readBattle(battle) } }),
    ...readRaidExtras(value),
  };
}

function readSortie(value: unknown, worldSeed: unknown): Sortie {
  if (!isRecord(value)) return invalid("sorties");
  if (value.type === "expedition") return readExpedition(value);
  if (value.type === "hunt") return readHunt(value, worldSeed);
  return value.type === "raid" ? readRaid(value) : invalid("sorties");
}

function readList(value: unknown, worldSeed: unknown): readonly Sortie[] {
  if (!Array.isArray(value)) return invalid("sorties");
  const sorties = value.map((entry) => readSortie(entry, worldSeed));
  if (new Set(sorties.map(sortieTarget)).size !== sorties.length) invalid("sorties");
  return sorties;
}

function readSingles(raw: Raw, version: number, offense: HeroId | null): readonly Sortie[] {
  const { expedition, hunt, raid, taming } = raw;
  const leader = offense === null ? {} : { leader: offense };
  const single = (value: unknown, since: number, more: Raw): Raw | null => {
    if (version < since || value === null) return null;
    return isRecord(value) ? { ...value, ...more } : invalid("sorties");
  };
  const trip = single(expedition, 2, raw.autoHarvest === true ? { auto: true } : {});
  const tamed = version >= 10 && isCount(taming) ? { taming } : {};
  const chase = single(hunt, 3, { ...tamed, ...leader });
  const attack = single(raid, 5, leader);
  const sorties: readonly (Sortie | null)[] = [
    trip === null ? null : readExpedition(trip),
    chase === null ? null : readHunt(chase, raw.worldSeed),
    attack === null ? null : readRaid(attack),
  ];
  return sorties
    .filter((sortie) => sortie !== null)
    .sort((one, other) => one.startedAt - other.startedAt);
}

export function readSorties(
  raw: Raw,
  version: number,
  offense: HeroId | null,
): { readonly sorties: readonly Sortie[] } {
  return {
    sorties:
      version >= 34 ? readList(raw.sorties, raw.worldSeed) : readSingles(raw, version, offense),
  };
}

function writeOutcome(outcome: Raid["outcome"]): Raw | null {
  if (outcome === null) return null;
  const { battle } = outcome;
  return {
    ...outcome,
    losses: writeTroops(outcome.losses),
    ...(battle === undefined ? {} : { battle: writeBattle(battle) }),
  };
}

export function writeSorties(sorties: readonly Sortie[]): readonly Raw[] {
  return sorties.map((sortie) => {
    if (sortie.type === "expedition") return { ...sortie };
    const extras = sortie.type === "raid" ? writeRaidExtras(sortie) : {};
    const outcome = writeOutcome(sortie.outcome);
    return { ...sortie, party: writeTroops(sortie.party), outcome, ...extras };
  });
}
