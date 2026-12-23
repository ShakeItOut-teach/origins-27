import { HERO_IDS, PLACE_KINDS, PREY_KINDS, TROOP_IDS } from "@o27/data";
import type { HeroId, TroopId } from "@o27/data";
import { readBattle, writeBattle } from "./save-battle";
import { isCount, isRecord } from "./save-guards";
import { LATER_TROOPS } from "./save-parts";
import { writeTroops } from "./save-paths";
import { readRaidExtras, writeRaidExtras } from "./save-raid";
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

function readHunt(value: Raw): Hunt {
  const what = "chasse";
  const { outcome, taming } = value;
  if (taming !== undefined && !isCount(taming)) invalid(what);
  if (outcome !== null && !isRecord(outcome)) return invalid("issue de la chasse");
  return {
    type: "hunt",
    prey: targetOf(value.prey, what),
    kind: PREY_KINDS.find((id) => id === value.kind) ?? invalid(what),
    ...counts(value, GROUP, what),
    party: readTroops(value.party, what),
    outcome:
      outcome === null
        ? null
        : {
            won: flag(outcome.won, "issue de la chasse"),
            struck: flag(outcome.struck, "issue de la chasse"),
            losses: readTroops(outcome.losses, "issue de la chasse"),
          },
    cancelled: flag(value.cancelled, what),
    ...(isCount(taming) ? { taming } : {}),
    ...readLeader(value, what),
  };
}

function readRaid(value: Raw): Raid {
  const what = "attaque";
  const { outcome } = value;
  if (outcome !== null && !isRecord(outcome)) return invalid("issue de l'attaque");
  return {
    type: "raid",
    rival: targetOf(value.rival, what),
    kind: PREY_KINDS.find((id) => id === value.kind) ?? invalid(what),
    ...counts(value, [...GROUP, "sugar", "bricks"], what),
    party: readTroops(value.party, what),
    outcome:
      outcome === null
        ? null
        : {
            won: flag(outcome.won, "issue de l'attaque"),
            struck: flag(outcome.struck, "issue de l'attaque"),
            losses: readTroops(outcome.losses, "issue de l'attaque"),
            ...(outcome.battle === undefined ? {} : { battle: readBattle(outcome.battle) }),
          },
    cancelled: flag(value.cancelled, what),
    ...readRaidExtras(value),
    ...readLeader(value, what),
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

function writeExpedition(sortie: Expedition): Raw {
  return {
    type: sortie.type,
    place: sortie.place,
    kind: sortie.kind,
    loot: sortie.loot,
    energy: sortie.energy,
    restMs: sortie.restMs,
    startedAt: sortie.startedAt,
    returnsAt: sortie.returnsAt,
    cancelled: sortie.cancelled,
    ...(sortie.auto === true ? { auto: true } : {}),
  };
}

function writeHunt(sortie: Hunt): Raw {
  const { outcome } = sortie;
  return {
    type: sortie.type,
    prey: sortie.prey,
    kind: sortie.kind,
    power: sortie.power,
    proteins: sortie.proteins,
    energy: sortie.energy,
    restMs: sortie.restMs,
    party: writeTroops(sortie.party),
    startedAt: sortie.startedAt,
    arrivesAt: sortie.arrivesAt,
    resolveAt: sortie.resolveAt,
    returnsAt: sortie.returnsAt,
    outcome:
      outcome === null
        ? null
        : { won: outcome.won, struck: outcome.struck, losses: writeTroops(outcome.losses) },
    cancelled: sortie.cancelled,
    ...(sortie.taming === undefined ? {} : { taming: sortie.taming }),
    ...(sortie.leader === undefined ? {} : { leader: sortie.leader }),
  };
}

function writeRaid(sortie: Raid): Raw {
  const { outcome } = sortie;
  return {
    type: sortie.type,
    rival: sortie.rival,
    kind: sortie.kind,
    power: sortie.power,
    sugar: sortie.sugar,
    bricks: sortie.bricks,
    proteins: sortie.proteins,
    energy: sortie.energy,
    restMs: sortie.restMs,
    party: writeTroops(sortie.party),
    startedAt: sortie.startedAt,
    arrivesAt: sortie.arrivesAt,
    resolveAt: sortie.resolveAt,
    returnsAt: sortie.returnsAt,
    outcome:
      outcome === null
        ? null
        : {
            won: outcome.won,
            struck: outcome.struck,
            losses: writeTroops(outcome.losses),
            ...(outcome.battle === undefined ? {} : { battle: writeBattle(outcome.battle) }),
          },
    cancelled: sortie.cancelled,
    ...writeRaidExtras(sortie),
    ...(sortie.leader === undefined ? {} : { leader: sortie.leader }),
  };
}

export function writeSorties(sorties: readonly Sortie[]): readonly Raw[] {
  return sorties.map((sortie) => {
    if (sortie.type === "expedition") return writeExpedition(sortie);
    return sortie.type === "hunt" ? writeHunt(sortie) : writeRaid(sortie);
  });
}
