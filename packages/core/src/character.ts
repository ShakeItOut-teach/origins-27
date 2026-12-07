/**
 * Le caractère des organismes simulés (ADR 0073) : pillard, défensif, paisible ou opportuniste.
 * Il ne change pas de la saison. Il est tiré par un générateur à lui, d'après la graine du monde
 * et la place : les tirages d'avant (noms, teintes, sortes, tempéraments) ne bougent pas.
 */
import { BALANCE, RIVAL_CHARACTERS } from "@o27/data";
import type { RivalCharacter } from "@o27/data";
import { createRng } from "./rng";

/** Le sel du caractère : il n'appartient qu'à ce tirage (C-16). */
const SALT = 0x4c957f2d;

/** Le caractère de l'organisme qui tient cette place (une case de la goutte, ou une place de l'océan). */
export function characterAt(worldSeed: number, column: number, row: number): RivalCharacter {
  const rng = createRng(
    (worldSeed ^ SALT ^ Math.imul(column, 0x27d4eb2f) ^ Math.imul(row, 0x165667b1)) >>> 0,
  );
  rng.next();
  const characters = BALANCE.rivals.characters;
  const total = RIVAL_CHARACTERS.reduce((sum, id) => sum + characters[id].weight, 0);
  let pick = rng.int(total);
  for (const id of RIVAL_CHARACTERS) {
    pick -= characters[id].weight;
    if (pick < 0) return id;
  }
  return "opportunist";
}
