import type { Creature } from "@o27/core";
import type { OrganelleId, TraitId } from "@o27/data";
import { MEMBRANE_WAVES } from "./membrane";

export interface CellShape {
  readonly creature: Pick<Creature, "size" | "traits">;
  readonly organelles: Readonly<Record<"cilia" | "wall", number>>;
  readonly building: OrganelleId | null;
}

export interface CellDisc {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export const BREATH = 0.03;
export const WHIP = { angle: 2.6, length: 0.95 } as const;
export const MOUTH = { angle: 0.35, reach: 1.14 } as const;
export const WALL = { single: 1.065, double: 1.1 } as const;
export const CYST = 1.17;
export const SWARM = { orbit: 1.42, sway: 0.08, body: 0.055 } as const;
export const BUDS = { angle: 0.6, apart: 2.1 } as const;

export const LENS_IN_ORGANELLES = 4;
const RIM = LENS_IN_ORGANELLES / 2;
const CREST = MEMBRANE_WAVES.reduce((sum, wave) => sum + wave.amplitude, 1);

export function cellBase(size: number): number {
  return 0.235 + Math.min(size, 12) * 0.0035;
}

export function ciliaLength(level: number, long: boolean): number {
  return (level > 0 ? 0.1 + 0.02 * level : 0) + (long ? 0.22 : 0);
}

const unitOf = (shape: CellShape): number =>
  cellBase(shape.creature.size) * (1 + BREATH) * LENS_IN_ORGANELLES;

export function cellBody(shape: CellShape): number {
  return unitOf(shape) * CREST;
}

export function cellReach({ creature, organelles, building }: CellShape): number {
  const has = (trait: TraitId): boolean => creature.traits.includes(trait);
  const walled = organelles.wall > 0 || building === "wall";
  return Math.max(
    CREST + ciliaLength(organelles.cilia, has("longCilia")),
    walled || has("thickWall")
      ? CREST * (walled && has("thickWall") ? WALL.double : WALL.single)
      : 0,
    has("cyst") ? CREST * CYST : 0,
    has("swarm") ? SWARM.orbit + SWARM.sway + SWARM.body : 0,
  );
}

const BESIDE: Readonly<Partial<Record<TraitId, readonly (readonly [number, number, number])[]>>> = {
  buds: [0, 1, 2].map((rank) => [BUDS.angle + rank * BUDS.apart, CREST * 1.03, 0.25] as const),
  mouth: [[MOUTH.angle, CREST * MOUTH.reach - 0.3, 0.32]],
  whip: [0.2, 0.45, 0.7, 0.95].map(
    (along) => [WHIP.angle, CREST + WHIP.length * along, 0.23] as const,
  ),
};

export function cellZone(shape: CellShape): CellDisc[] {
  const unit = unitOf(shape);
  const beside = shape.creature.traits.flatMap((trait) => BESIDE[trait] ?? []);
  return [
    { x: 0, y: 0, r: Math.min(RIM, unit * cellReach(shape)) },
    ...beside.map(([angle, far, r]) => {
      const reach = Math.min(unit * far, RIM - unit * r);
      return { x: reach * Math.cos(angle), y: reach * Math.sin(angle), r: unit * r };
    }),
  ];
}
