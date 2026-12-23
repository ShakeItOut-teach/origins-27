import { HERO_IDS, PLACE_KINDS, PREY_KINDS, TROOP_IDS } from "@o27/data";
import type { HeroId, TroopId } from "@o27/data";
import { readBattle, writeBattle } from "./save-battle";
import { isCount, isRecord } from "./save-guards";
import { LATER_TROOPS } from "./save-parts";
import { writeTroops } from "./save-paths";
import { readRaidExtras, withWholeInstants, writeRaidExtras } from "./save-raid";
import { PLACE_ID } from "./save-reports";
import { sortieTarget } from "./sorties";
import type { Expedition, Hunt, Raid, Sortie } from "./types";

type Raw = Readonly<Record<string, unknown>>;

const COMMON = ["energy", "restMs", "startedAt", "returnsAt"] as const;
const GROUP = [...COMMON, "power", "proteins", "arrivesAt", "resolveAt"] as const;

function invalid(what: string): never {
  throw new TypeError(`sauvegarde invalide : ${what}`);
}

function counts<K extends string>(value: Raw, keys: readonly K[], what: string): Record<K, number> {
  return Object.fromEntries(
    keys.map((key) => {
      const entry = value[key];
      return [key, isCount(entry) ? entry : invalid(what)];
    }),
  ) as Record<K, number>;
}

function targetOf(value: unknown, what: string): string {
  return typeof value === "string" && PLACE_ID.test(value) ? value : invalid(what);
}

function flag(value: unknown, what: string): boolean {
  return typeof value === "boolean" ? value : invalid(what);
}

function readTroops(value: unknown, what: string): Record<TroopId, number> {
  if (!isRecord(value)) return invalid(what);
  const known = Object.fromEntries(
    TROOP_IDS.map((id) => [
      id,
      value[id] === undefined && LATER_TROOPS.includes(id) ? 0 : value[id],
    ]),
  );
  return counts(known, TROOP_IDS, what);
}

function readLeader(value: Raw, what: string): { readonly leader?: HeroId } {
  if (value.leader === undefined) return {};
  const leader = HERO_IDS.find((id) => id === value.leader);
  return leader === undefined ? invalid(what) : { leader };
}

function readExpedition(value: Raw): Expedition {
  const what = "expédition";
  if (value.auto !== undefined && value.auto !== true) invalid(what);
  return {
    type: "expedition",
    place: targetOf(value.place, what),
    kind: PLACE_KINDS.find((id) => id === value.kind) ?? invalid(what),
    ...counts(value, ["loot", ...COMMON], what),
    cancelled: flag(value.cancelled, what),
    ...(value.auto === true ? { auto: true } : {}),
  };
}

function readGroup(group: Raw, what: string) {
  const value = withWholeInstants(group);
  if (!isRecord(value)) return invalid(what);
  const { outcome } = value;
  if (outcome !== null && !isRecord(outcome)) return invalid(what);
  return {
    kind: PREY_KINDS.find((id) => id === value.kind) ?? invalid(what),
    ...counts(value, GROUP, what),
    party: readTroops(value.party, what),
    outcome:
      outcome === null
        ? null
        : {
            won: flag(outcome.won, what),
            struck: flag(outcome.struck, what),
            losses: readTroops(outcome.losses, what),
          },
    cancelled: flag(value.cancelled, what),
    ...readLeader(value, what),
  };
}

function readHunt(value: Raw): Hunt {
  const what = "chasse";
  const { prey, taming } = value;
  return {
    type: "hunt",
    prey: targetOf(prey, what),
    ...readGroup(value, what),
    ...(taming === undefined ? {} : { taming: isCount(taming) ? taming : invalid(what) }),
  };
}

function readRaid(value: Raw): Raid {
  const what = "attaque";
  const group = readGroup(value, what);
  const battle = isRecord(value.outcome) ? value.outcome.battle : undefined;
  return {
    type: "raid",
    rival: targetOf(value.rival, what),
    ...group,
    ...counts(value, ["sugar", "bricks"], what),
    ...(group.outcome === null || battle === undefined
      ? {}
      : { outcome: { ...group.outcome, battle: readBattle(battle) } }),
    ...readRaidExtras(value),
  };
}

function readSortie(value: unknown): Sortie {
  if (!isRecord(value)) return invalid("sorties");
  if (value.type === "expedition") return readExpedition(value);
  if (value.type === "hunt") return readHunt(value);
  return value.type === "raid" ? readRaid(value) : invalid("sorties");
}

function readList(value: unknown): readonly Sortie[] {
  if (!Array.isArray(value)) return invalid("sorties");
  const sorties = value.map(readSortie);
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
  const trip = single(expedition, 2, {});
  const tamed = version >= 10 && isCount(taming) ? { taming } : {};
  const chase = single(hunt, 3, { ...tamed, ...leader });
  const attack = single(raid, 5, leader);
  const sorties: readonly (Sortie | null)[] = [
    trip === null ? null : readExpedition(trip),
    chase === null ? null : readHunt(chase),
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
  return { sorties: version >= 34 ? readList(raw.sorties) : readSingles(raw, version, offense) };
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
