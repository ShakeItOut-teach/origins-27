import { z } from "zod/mini";
import { PowerSchema } from "./hero-powers";
import { STAT_IDS } from "./ids";

export const HERO_RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
export type HeroRarity = (typeof HERO_RARITIES)[number];

export const HERO_ROLES = ["attack", "defense", "mixed", "movement"] as const;
export type HeroRole = (typeof HERO_ROLES)[number];

export const HERO_IDS = [
  "heros-ammonite",
  "heros-limule",
  "heros-bothriolepis",
  "heros-coelacanthe",
  "heros-tiktaalik",
  "heros-archelon",
  "heros-helicoprion",
  "heros-ichtyosaure",
  "heros-plesiosaure",
  "heros-dunkleosteus",
  "heros-basilosaurus",
  "heros-liopleurodon",
  "heros-mosasaure",
  "heros-megalodon",
  "heros-xiphactinus",
  "heros-sarcosuchus",
  "heros-jaekelopterus",
  "heros-livyatan",
  "heros-spinosaure",
  "heros-leedsichthys",
] as const;
export type HeroId = (typeof HERO_IDS)[number];

export const HeroSchema = z.strictObject({
  rarity: z.enum(HERO_RARITIES),
  role: z.enum(HERO_ROLES),
  unique: z.nullable(
    z.strictObject({ stat: z.enum(STAT_IDS), percent: z.int().check(z.gte(-50), z.lte(50)) }),
  ),
  power: z.nullable(PowerSchema),
});

export const ROSTER: Readonly<Record<HeroId, z.infer<typeof HeroSchema>>> = {
  "heros-ammonite": {
    rarity: "common",
    role: "defense",
    unique: { stat: "storage", percent: 5 },
    power: null,
  },
  "heros-limule": {
    rarity: "common",
    role: "attack",
    unique: { stat: "losses", percent: -5 },
    power: null,
  },
  "heros-bothriolepis": {
    rarity: "common",
    role: "defense",
    unique: { stat: "upkeep", percent: -5 },
    power: null,
  },
  "heros-coelacanthe": {
    rarity: "uncommon",
    role: "mixed",
    unique: { stat: "losses", percent: -8 },
    power: null,
  },
  "heros-tiktaalik": {
    rarity: "uncommon",
    role: "mixed",
    unique: { stat: "travelTime", percent: -8 },
    power: null,
  },
  "heros-archelon": {
    rarity: "uncommon",
    role: "defense",
    unique: { stat: "storage", percent: 8 },
    power: null,
  },
  "heros-helicoprion": {
    rarity: "rare",
    role: "attack",
    unique: { stat: "huntProteins", percent: 10 },
    power: null,
  },
  "heros-ichtyosaure": {
    rarity: "rare",
    role: "movement",
    unique: { stat: "gather", percent: 10 },
    power: null,
  },
  "heros-plesiosaure": {
    rarity: "rare",
    role: "attack",
    unique: { stat: "carry", percent: 10 },
    power: null,
  },
  "heros-dunkleosteus": {
    rarity: "epic",
    role: "attack",
    unique: { stat: "losses", percent: -10 },
    power: null,
  },
  "heros-basilosaurus": {
    rarity: "epic",
    role: "movement",
    unique: { stat: "huntProteins", percent: 15 },
    power: null,
  },
  "heros-liopleurodon": {
    rarity: "legendary",
    role: "attack",
    unique: null,
    power: {
      id: "critical",
      effects: [
        { stat: "attack", percent: 10, perStar: 4 },
        { stat: "losses", percent: -4, perStar: -1 },
      ],
    },
  },
  "heros-mosasaure": {
    rarity: "legendary",
    role: "attack",
    unique: null,
    power: { id: "dodge", effects: [{ stat: "losses", percent: -7, perStar: -2 }] },
  },
  "heros-megalodon": {
    rarity: "mythic",
    role: "attack",
    unique: null,
    power: {
      id: "jaws",
      effects: [
        { stat: "attack", percent: 10, perStar: 3 },
        { stat: "losses", percent: -10, perStar: -3 },
      ],
    },
  },
  "heros-xiphactinus": {
    rarity: "legendary",
    role: "attack",
    unique: null,
    power: {
      id: "sprint",
      effects: [
        { stat: "travelTime", percent: -10, perStar: -3 },
        { stat: "losses", percent: -6, perStar: -2 },
      ],
    },
  },
  "heros-sarcosuchus": {
    rarity: "legendary",
    role: "defense",
    unique: null,
    power: {
      id: "scales",
      effects: [
        { stat: "defense", percent: 10, perStar: 3 },
        { stat: "losses", percent: -7, perStar: -2 },
      ],
    },
  },
  "heros-jaekelopterus": {
    rarity: "legendary",
    role: "defense",
    unique: null,
    power: {
      id: "claws",
      effects: [
        { stat: "attack", percent: 14, perStar: 4 },
        { stat: "defense", percent: 14, perStar: 4 },
      ],
    },
  },
  "heros-livyatan": {
    rarity: "mythic",
    role: "attack",
    unique: null,
    power: {
      id: "jaws",
      effects: [
        { stat: "attack", percent: 12, perStar: 4 },
        { stat: "losses", percent: -8, perStar: -2 },
      ],
    },
  },
  "heros-spinosaure": {
    rarity: "mythic",
    role: "attack",
    unique: null,
    power: {
      id: "sail",
      effects: [
        { stat: "attack", percent: 16, perStar: 5 },
        { stat: "defense", percent: 16, perStar: 5 },
      ],
    },
  },
  "heros-leedsichthys": {
    rarity: "mythic",
    role: "defense",
    unique: null,
    power: {
      id: "colossus",
      effects: [
        { stat: "defense", percent: 14, perStar: 5 },
        { stat: "losses", percent: -8, perStar: -2 },
      ],
    },
  },
};
