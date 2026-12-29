/**
 * Ce qu'une attaque en route garde en plus de ses chiffres, écrit et relu à part de `player.ts` :
 * la place d'un humain visé, la bulle attrapée, le héros parti avec elle (ADR 0146) et le bonus
 * d'attaque du départ (version 33). Une forme inattendue est refusée (règle B-20) ; une attaque
 * d'avant, sans héros ni bonus, se relit telle quelle.
 */
import { heroOf, writeHero } from "./save-battle";
import { isCount } from "./save-guards";
import type { Raid } from "./types";

type Grudge = Pick<Raid, "avenges" | "friend" | "foe">;
type RaidExtras = Pick<Raid, "versus" | "struck" | "hero" | "attackPercent"> & Grudge;

/** Le bonus d'attaque du départ : un nombre fini ; absent d'une attaque d'avant la version 33. */
function attackPercentOf(value: unknown, bad: () => never): Pick<Raid, "attackPercent"> {
  if (value === undefined) return {};
  return typeof value === "number" && Number.isFinite(value) ? { attackPercent: value } : bad();
}

function writeRevenge(raid: Raid): Grudge {
  return {
    ...(raid.avenges === undefined ? {} : { avenges: raid.avenges }),
    ...(raid.friend === true ? { friend: true } : {}),
    ...(raid.foe === undefined ? {} : { foe: raid.foe }),
  };
}

function readRevenge(
  { avenges, friend, foe }: Readonly<Record<string, unknown>>,
  bad: () => never,
): Grudge {
  if (avenges !== undefined && !isCount(avenges)) return bad();
  if (friend !== undefined && friend !== true) return bad();
  if (foe !== undefined && (typeof foe !== "string" || foe === "")) return bad();
  return {
    ...(avenges === undefined ? {} : { avenges }),
    ...(friend === undefined ? {} : { friend }),
    ...(foe === undefined ? {} : { foe }),
  };
}

export function writeRaidExtras(raid: Raid): RaidExtras {
  return {
    ...(raid.versus === undefined ? {} : { versus: raid.versus }),
    ...(raid.struck === true ? { struck: true } : {}),
    ...writeHero(raid.hero),
    ...(raid.attackPercent === undefined ? {} : { attackPercent: raid.attackPercent }),
    ...writeRevenge(raid),
  };
}

export function readRaidExtras(value: Readonly<Record<string, unknown>>): RaidExtras {
  const bad = (): never => {
    throw new TypeError("sauvegarde invalide : attaque en route");
  };
  return {
    ...(isCount(value.versus) ? { versus: value.versus } : {}),
    ...(value.struck === true ? { struck: true } : {}),
    ...heroOf(value.hero, bad),
    ...attackPercentOf(value.attackPercent, bad),
    ...readRevenge(value, bad),
  };
}
