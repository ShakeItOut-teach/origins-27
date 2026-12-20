/**
 * Ce qu'une attaque en route garde en plus de ses chiffres, écrit et relu à part de `player.ts` :
 * la place d'un humain visé, la bulle attrapée, et le héros parti avec elle (ADR 0146). Une forme
 * inattendue du héros est refusée (règle B-20) ; une attaque d'avant, sans héros, se relit telle
 * quelle.
 */
import { heroOf, writeHero } from "./save-battle";
import type { Raid } from "./types";

type RaidExtras = Pick<Raid, "versus" | "struck" | "hero">;

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function writeRaidExtras(raid: Raid): RaidExtras {
  return {
    ...(raid.versus === undefined ? {} : { versus: raid.versus }),
    ...(raid.struck === true ? { struck: true } : {}),
    ...writeHero(raid.hero),
  };
}

export function readRaidExtras(value: Readonly<Record<string, unknown>>): RaidExtras {
  const bad = (): never => {
    throw new TypeError("sauvegarde invalide : héros de l'attaque");
  };
  return {
    ...(isCount(value.versus) ? { versus: value.versus } : {}),
    ...(value.struck === true ? { struck: true } : {}),
    ...heroOf(value.hero, bad),
  };
}
