/**
 * Ce qu'une attaque en route garde en plus de ses chiffres, écrit et relu à part de `player.ts` :
 * la place d'un humain visé, la bulle attrapée, le héros parti avec elle (ADR 0146) et le bonus
 * d'attaque du départ (version 33). Une forme inattendue est refusée (règle B-20) ; une attaque
 * d'avant, sans héros ni bonus, se relit telle quelle.
 */
import { heroOf, writeHero } from "./save-battle";
import { isCount, isRecord } from "./save-guards";
import type { Raid } from "./types";

type RaidExtras = Pick<Raid, "versus" | "struck" | "hero" | "attackPercent">;

/** Le bonus d'attaque du départ : un nombre fini ; absent d'une attaque d'avant la version 33. */
function attackPercentOf(value: unknown, bad: () => never): Pick<Raid, "attackPercent"> {
  if (value === undefined) return {};
  return typeof value === "number" && Number.isFinite(value) ? { attackPercent: value } : bad();
}

export function writeRaidExtras(raid: Raid): RaidExtras {
  return {
    ...(raid.versus === undefined ? {} : { versus: raid.versus }),
    ...(raid.struck === true ? { struck: true } : {}),
    ...writeHero(raid.hero),
    ...(raid.attackPercent === undefined ? {} : { attackPercent: raid.attackPercent }),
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
  };
}

function wholeInstant(value: unknown): unknown {
  return typeof value === "number" && isCount(value * 2) ? Math.floor(value) : value;
}

export function withWholeInstants(sortie: unknown): unknown {
  if (!isRecord(sortie)) return sortie;
  const { arrivesAt, resolveAt } = sortie;
  return { ...sortie, arrivesAt: wholeInstant(arrivesAt), resolveAt: wholeInstant(resolveAt) };
}
