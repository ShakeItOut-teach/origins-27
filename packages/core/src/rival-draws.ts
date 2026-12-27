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

const NAME_START = ["Vo", "Li", "Ka", "Mu", "Ze", "Ty", "Or", "Ba", "Ni", "Sy", "Ra", "Pe"];
const NAME_MIDDLE = ["ra", "mu", "lo", "xi", "ne", "ta", "vi", "go", "", ""];
const NAME_END = ["x", "le", "s", "ris", "dia", "tor", "lla", "ne", "phe", "nor"];

export function cellRng(worldSeed: number, column: number, row: number): Rng {
  const rng = createRng(
    (worldSeed ^ 0x3c6ef372 ^ Math.imul(column, 0x9e3779b1) ^ Math.imul(row, 0x85ebca6b)) >>> 0,
  );
  rng.next();
  rng.next();
  return rng;
}

/** Un nom de trois syllabes, tiré dans la suite donnée. */
export function drawName(rng: Rng): string {
  const pickFrom = (list: readonly string[]): string => list[rng.int(list.length)] ?? "";
  return `${pickFrom(NAME_START)}${pickFrom(NAME_MIDDLE)}${pickFrom(NAME_END)}`;
}

export function organismNames(): readonly string[] {
  return NAME_START.flatMap((start) =>
    NAME_MIDDLE.flatMap((middle) => NAME_END.map((end) => `${start}${middle}${end}`)),
  );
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
    readonly name: string;
    readonly kind: PreyKind;
    readonly temper: number;
    readonly character: RivalCharacter;
  } => {
    const rng = cellRng(worldSeed, slot, 0x4f1b);
    const name = drawName(rng);
    const kind = drawKind(rng);
    const temper = drawTemper(rng);
    return { name, kind, temper, character: characterAt(worldSeed, slot, 0x4f1b) };
  },
);
