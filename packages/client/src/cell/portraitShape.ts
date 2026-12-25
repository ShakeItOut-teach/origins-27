import { createRng } from "@o27/core";
import type { OutlineId } from "@o27/data";
import { f as round } from "../game/troopKit";
import { MEMBRANE_WAVES } from "./membrane";

export const PORTRAIT_SIDE = 100;
const CENTER = PORTRAIT_SIDE / 2;
const TURN = Math.PI * 2;
const STEPS = 96;
const LIGHT = Math.PI * 1.25;
const SHADE = LIGHT - Math.PI;

const RADII: Readonly<Record<OutlineId, number>> = {
  membrane: 46,
  cilia: 40.5,
  cuirass: 40.5,
  ferns: 38,
};

type Bulge = (angle: number) => number;

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface CellInside {
  readonly nucleus: Spot;
  readonly nucleolus: Spot;
  readonly vacuole: Spot;
  readonly vesicles: readonly Spot[];
  readonly mitochondria: readonly (Pick<Spot, "x" | "y"> & { readonly turn: number })[];
}

export interface Frond {
  readonly stem: string;
  readonly leaves: string;
}

export interface PortraitShape {
  readonly radius: number;
  readonly ring: (scale: number) => string;
  readonly inside: CellInside;
  readonly hatches: string;
  readonly shine: string;
}

const point = (x: number, y: number): string => `${round(x)} ${round(y)}`;

function polar(angle: number, reach: number): string {
  return point(CENTER + Math.cos(angle) * reach, CENTER + Math.sin(angle) * reach);
}

function bulgeOf(seed: number): Bulge {
  const rng = createRng(seed);
  const waves = MEMBRANE_WAVES.map(({ amplitude, lobes }) => ({
    lobes,
    phase: rng.next() * TURN,
    amplitude: amplitude * (0.7 + rng.next() * 0.5),
  }));
  return (angle) =>
    waves.reduce(
      (sum, { amplitude, lobes, phase }) => sum + amplitude * Math.sin(lobes * angle + phase),
      1,
    );
}

function ringPath(bulge: Bulge, reach: number): string {
  const points = Array.from({ length: STEPS }, (_, index) => {
    const angle = (index / STEPS) * TURN;
    return polar(angle, reach * bulge(angle));
  });
  return `M${points.join("L")}Z`;
}

function spotAt(angle: number, reach: number, r: number): Spot {
  return { x: CENTER + Math.cos(angle) * reach, y: CENTER + Math.sin(angle) * reach, r };
}

function insideOf(seed: number, radius: number, bulge: Bulge, small: boolean): CellInside {
  const rng = createRng(seed ^ 0x9e3779b9);
  const start = rng.next() * TURN;
  const nucleus = spotAt(start, radius * 0.1, radius * 0.34);
  const vesicles = Array.from({ length: small ? 0 : 34 }, () => {
    const angle = rng.next() * TURN;
    const reach = (0.44 + 0.4 * Math.sqrt(rng.next())) * radius * bulge(angle);
    return spotAt(angle, reach, 0.5 + rng.next() * 0.8);
  });
  const mitochondria = (small ? [] : [2.3, 4]).map((away) => {
    const { x, y } = spotAt(start + away, radius * 0.6, 0);
    return { x, y, turn: Math.round(rng.next() * 180) };
  });
  return {
    nucleus,
    nucleolus: {
      x: nucleus.x + nucleus.r * 0.18,
      y: nucleus.y + nucleus.r * 0.12,
      r: nucleus.r * 0.36,
    },
    vacuole: spotAt(start + 5.4, radius * 0.6, radius * 0.15),
    vesicles,
    mitochondria,
  };
}

function hatchesOf(radius: number, bulge: Bulge): string {
  return Array.from({ length: 58 }, (_, index) => {
    const angle = SHADE - 1.3 + (index / 57) * 2.6;
    const facing = Math.cos(angle - SHADE);
    const reach = radius * bulge(angle);
    return `M${polar(angle, reach * 0.95)}L${polar(angle, reach * (0.95 - 0.13 * facing * facing))}`;
  }).join("");
}

function shineOf(radius: number, bulge: Bulge): string {
  const points = Array.from({ length: 15 }, (_, index) => {
    const angle = LIGHT - 0.62 + (index / 14) * 1.24;
    return polar(angle, radius * 0.88 * bulge(angle));
  });
  return `M${points.join("L")}`;
}

export function portraitShape(seed: number, outline: OutlineId, small = false): PortraitShape {
  const bulge = bulgeOf(seed);
  const radius = RADII[outline];
  return {
    radius,
    ring: (scale) => ringPath(bulge, radius * scale),
    inside: insideOf(seed, radius, bulge, small),
    hatches: small ? "" : hatchesOf(radius, bulge),
    shine: shineOf(radius, bulge),
  };
}

export function ciliaPath(seed: number, small: boolean): string {
  const bulge = bulgeOf(seed);
  const count = small ? 18 : 48;
  const length = small ? 7.5 : 6.2;
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TURN;
    const root = RADII.cilia * bulge(angle);
    const tip = angle + 0.14 + 0.05 * Math.sin(index);
    return `M${polar(angle, root)}Q${polar(angle + 0.05, root + length * 0.6)} ${polar(tip, root + length)}`;
  }).join("");
}

export function cuirassPath(seed: number, small: boolean): string {
  const bulge = bulgeOf(seed);
  const count = small ? 10 : 18;
  const half = (Math.PI / count) * (small ? 0.86 : 0.92);
  const [shoulder, top] = small ? [6.4, 7.6] : [5.2, 6.4];
  return Array.from({ length: count }, (_, index) => {
    const middle = (index / count) * TURN - Math.PI / 2;
    const at = (part: number, height: number): string => {
      const angle = middle + half * part;
      return polar(angle, (RADII.cuirass + height) * bulge(angle));
    };
    const corners = [
      at(-1, 1.4),
      at(-1, shoulder),
      at(-0.55, top),
      at(0.55, top),
      at(1, shoulder),
      at(1, 1.4),
    ];
    return `M${corners.join("L")}Z`;
  }).join("");
}

function leafPath(from: Pick<Spot, "x" | "y">, direction: number, length: number): string {
  const reach = { x: Math.cos(direction) * length, y: Math.sin(direction) * length };
  const middle = { x: from.x + reach.x * 0.4, y: from.y + reach.y * 0.4 };
  const wide = { x: -reach.y * 0.5, y: reach.x * 0.5 };
  const tip = point(from.x + reach.x, from.y + reach.y);
  const one = point(middle.x + wide.x, middle.y + wide.y);
  const other = point(middle.x - wide.x, middle.y - wide.y);
  return `M${point(from.x, from.y)}Q${one} ${tip}Q${other} ${point(from.x, from.y)}Z`;
}

function frondOf(side: 1 | -1, small: boolean): Frond {
  const steps = small ? 6 : 16;
  const at = (part: number): Spot =>
    spotAt(Math.PI / 2 - side * (0.07 + part * 2.05), RADII.ferns + 3, 0);
  const spots = Array.from({ length: steps + 1 }, (_, index) => at(index / steps));
  const leaves = spots.slice(1).flatMap((spot, index) => {
    const part = (index + 1) / steps;
    const next = at(part + 0.02);
    const along = Math.atan2(next.y - spot.y, next.x - spot.x);
    const long = (small ? 10.5 : 8.2) * (1 - part * 0.5);
    return [along - side * 0.95, along + side * 0.95].flatMap((direction, turn) =>
      turn === 0
        ? [leafPath(spot, direction, long)]
        : small
          ? []
          : [leafPath(spot, direction, long * 0.5)],
    );
  });
  return { stem: `M${spots.map(({ x, y }) => point(x, y)).join("L")}`, leaves: leaves.join("") };
}

export function fernFronds(small: boolean): readonly Frond[] {
  return [frondOf(1, small), frondOf(-1, small)];
}
