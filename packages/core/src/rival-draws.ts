/**
 * Le hasard semé des rivaux et des organismes de l'océan : leur nom, leur type et leur
 * tempérament ne dépendent que de la graine du monde et de leur place.
 */
import { BALANCE, PREY_KINDS } from "@o27/data";
import type { PreyKind, RivalCharacter } from "@o27/data";
import { characterAt } from "./character";
import { perSlot } from "./memo";
import { createRng } from "./rng";
import type { Rng } from "./rng";
import { specimenAt } from "./specimen";
import type { Specimen } from "./specimen";

const RETIRED_NAME_DRAWS = 3;

export function cellRng(worldSeed: number, column: number, row: number): Rng {
  const rng = createRng(
    (worldSeed ^ 0x3c6ef372 ^ Math.imul(column, 0x9e3779b1) ^ Math.imul(row, 0x85ebca6b)) >>> 0,
  );
  rng.next();
  rng.next();
  return rng;
}

export function skipRetiredName(rng: Rng): void {
  for (let draw = 0; draw < RETIRED_NAME_DRAWS; draw += 1) rng.next();
}

/** Le type d'un rival, tiré dans la suite donnée. */
export function drawKind(rng: Rng): PreyKind {
  return PREY_KINDS[rng.int(PREY_KINDS.length)] ?? "soft";
}

/** Le tempérament d'un rival, tiré dans la suite donnée. */
export function drawTemper(rng: Rng): number {
  const { temperMinPercent, temperMaxPercent } = BALANCE.rivals;
  return temperMinPercent + rng.int(temperMaxPercent - temperMinPercent + 1);
}

/**
 * Le nom, le type, le tempérament et le caractère (ADR 0073) d'un organisme de l'océan, tirés
 * une fois par place. Le caractère vient de sa propre suite : il ne déplace aucun autre tirage.
 */
export const organismDraw = perSlot(
  (
    worldSeed: number,
    slot: number,
  ): {
    readonly name: Specimen;
    readonly kind: PreyKind;
    readonly temper: number;
    readonly character: RivalCharacter;
  } => {
    const rng = cellRng(worldSeed, slot, 0x4f1b);
    skipRetiredName(rng);
    const kind = drawKind(rng);
    const temper = drawTemper(rng);
    return {
      name: specimenAt(slot),
      kind,
      temper,
      character: characterAt(worldSeed, slot, 0x4f1b),
    };
  },
);
