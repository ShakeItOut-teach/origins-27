import type { HeroRarity } from "@o27/data";
import type { Plankton } from "../cell/plankton";
import type { Reveal } from "./heroReveal";
import { isUnlocked } from "./revealKind";

export type PartyLevel = "again" | "star" | HeroRarity;

export interface Garland {
  readonly figure: Plankton;
  readonly count: number;
  readonly off: number;
  readonly size: number;
  readonly tone: number;
  readonly reach: number;
  readonly foot?: number;
  readonly wave: number;
  readonly turn: number;
}

export interface Swarm {
  readonly figure: Plankton;
  readonly count: number;
  readonly size: number;
  readonly tone: number;
  readonly wave: number;
  readonly reach?: number;
  readonly rise?: number;
}

export interface Guest {
  readonly figure: Plankton;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly tone: number;
  readonly wave: number;
}

export interface Party {
  readonly duration: `--dur-party-${Exclude<PartyLevel, "star">}`;
  readonly garlands: readonly Garland[];
  readonly swarms: readonly Swarm[];
  readonly guests: readonly Guest[];
  readonly gathering: number;
  readonly giant: boolean;
}

const ring = (
  figure: Plankton,
  count: number,
  [off, size]: readonly [number, number],
  tone: number,
  [wave, turn]: readonly [number, number],
): Garland => ({ figure, count, off, size, tone, reach: 1, wave, turn });

const swarm = (
  figure: Plankton,
  count: number,
  size: number,
  tone: number,
  wave: number,
): Swarm => ({ figure, count, size, tone, wave });

const pair = (
  figure: Plankton,
  [x, y]: readonly [number, number],
  size: number,
  tone: number,
  wave: number,
): Guest[] => [
  { figure, x: -x, y, size, tone, wave },
  { figure, x, y, size, tone, wave },
];

export const PARTIES: Readonly<Record<PartyLevel, Party>> = {
  again: {
    duration: "--dur-party-again",
    garlands: [],
    swarms: [swarm("bubble", 12, 12, 0, 0.1)],
    guests: [],
    gathering: 0,
    giant: false,
  },
  star: {
    duration: "--dur-party-again",
    garlands: [{ ...ring("star", 14, [22, 26], 0, [0.05, 0]), foot: 0.17, reach: 0.94 }],
    swarms: [{ ...swarm("bubble", 14, 13, 0, 0.05), reach: 0.36, rise: 0 }],
    guests: [],
    gathering: 0,
    giant: false,
  },
  common: {
    duration: "--dur-party-common",
    garlands: [{ ...ring("disc", 10, [24, 22], 0, [0.2, 0]), reach: 0.42 }],
    swarms: [swarm("bubble", 14, 13, 0, 0.1)],
    guests: [],
    gathering: 0,
    giant: false,
  },
  uncommon: {
    duration: "--dur-party-uncommon",
    garlands: [
      { ...ring("leaf", 22, [24, 34], 0, [0.15, 0]), reach: 0.8 },
      { ...ring("disc", 10, [54, 16], 0, [0.35, 0]), reach: 0.62 },
    ],
    swarms: [swarm("bubble", 14, 13, 0, 0.08), swarm("egg", 10, 15, 0, 0.2)],
    guests: [],
    gathering: 0,
    giant: false,
  },
  rare: {
    duration: "--dur-party-rare",
    garlands: [
      ring("leaf", 34, [22, 34], 0, [0.12, 0]),
      ring("star", 20, [58, 32], 0, [0.34, 0.06]),
    ],
    swarms: [
      swarm("bubble", 16, 13, 0, 0.06),
      swarm("egg", 14, 15, 0, 0.16),
      swarm("larva", 12, 22, 0, 0.3),
    ],
    guests: [],
    gathering: 0,
    giant: false,
  },
  epic: {
    duration: "--dur-party-epic",
    garlands: [
      ring("disc", 32, [18, 24], 0, [0.1, 0.08]),
      ring("leaf", 38, [48, 38], 0, [0.24, 0]),
      ring("radiolarian", 20, [88, 44], 0, [0.4, -0.08]),
    ],
    swarms: [
      swarm("bubble", 18, 14, 0, 0.05),
      swarm("egg", 20, 16, 0, 0.12),
      swarm("larva", 20, 24, 0, 0.25),
      swarm("egg", 18, 14, 0, 0.42),
    ],
    guests: [],
    gathering: 0,
    giant: false,
  },
  legendary: {
    duration: "--dur-party-legendary",
    garlands: [
      ring("disc", 32, [18, 24], 1, [0.08, 0.1]),
      ring("fan", 28, [52, 48], 0, [0.2, 0]),
      ring("star", 30, [96, 34], 1, [0.34, -0.1]),
      ring("leaf", 58, [132, 40], 0, [0.46, 0.06]),
    ],
    swarms: [
      swarm("bubble", 22, 15, 0, 0.04),
      swarm("egg", 26, 17, 0, 0.1),
      swarm("larva", 24, 24, 1, 0.24),
      swarm("egg", 24, 15, 0, 0.4),
      swarm("bubble", 18, 14, 0, 0.52),
    ],
    guests: pair("medusa", [0.72, -0.72], 92, 0, 0.3),
    gathering: 0,
    giant: false,
  },
  mythic: {
    duration: "--dur-party-mythic",
    garlands: [
      ring("disc", 34, [18, 24], 0, [0.26, 0.12]),
      ring("fan", 28, [52, 48], 1, [0.32, 0]),
      ring("star", 32, [96, 36], 2, [0.4, -0.12]),
      ring("radiolarian", 32, [134, 46], 3, [0.48, 0.1]),
      ring("leaf", 74, [174, 44], 4, [0.55, 0]),
      ring("fan", 46, [220, 58], 2, [0.62, -0.06]),
      ring("disc", 74, [264, 34], 3, [0.68, 0.06]),
    ],
    swarms: [
      swarm("bubble", 26, 16, 0, 0.22),
      swarm("egg", 34, 18, 1, 0.25),
      swarm("larva", 28, 26, 2, 0.34),
      swarm("egg", 34, 16, 3, 0.46),
      swarm("larva", 24, 24, 4, 0.56),
      swarm("bubble", 24, 15, 0, 0.62),
    ],
    guests: [
      ...pair("medusa", [0.74, -0.74], 104, 1, 0.42),
      ...pair("medusa", [0.8, 0.5], 72, 4, 0.52),
    ],
    gathering: 130,
    giant: true,
  },
};

export function partyLevel(reveal: Reveal, rarity: HeroRarity): PartyLevel | null {
  if (reveal.kind === "cells") return null;
  return isUnlocked(reveal) ? rarity : "again";
}
