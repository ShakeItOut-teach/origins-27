import { BALANCE, BIRTH_ORGANELLES, HEROES, SEASON_DAYS, UNLOCKS, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  SAVE_VERSION,
  DAY_MS,
  createPlayer,
  deserializeState,
  heroArmyPercent,
  levelDuration,
  heroHousePercent,
  heroSlotBonusIn,
  modifierPercent,
  partyOf,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";
import { departing, ledBy } from "./sortie-hero";
import { SAVE_V34_COMPANION, SAVE_V34_SITE, SAVE_V34_TAMING } from "./saves-compagnon.fixture";

const HOUR = 3_600_000;
const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS + HOUR;

const OWNED = {
  "heros-limule": { level: 1, stars: 0, experience: 0 },
  "heros-archelon": { level: 1, stars: 0, experience: 0 },
} as const;

function player(symbiosome: number, heroes: Partial<PlayerState["heroes"]> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 9,
    organelles: { ...base.organelles, nucleus: 20, symbiosome },
    heroes: { ...base.heroes, owned: OWNED, ...heroes },
  };
}

function perLevel(): number {
  const { effect } = BALANCE.organelles.symbiosome;
  if (effect.kind !== "heroHouse") throw new Error("Symbiosome : effet attendu « heroHouse »");
  return effect.attackPercentPerLevel;
}

const LEADING = { offense: "heros-limule" } as const;

const LED_HUNT = {
  type: "hunt",
  prey: "p:0:0:0",
  kind: "fleeing",
  power: 1,
  proteins: 0,
  energy: 0,
  restMs: 0,
  party: partyOf({ hunter: 1 }),
  startedAt: NOW,
  arrivesAt: NOW + 1,
  resolveAt: NOW + 2,
  returnsAt: NOW + 3,
  outcome: null,
  cancelled: false,
  leader: "heros-limule",
} as const;

describe("le Symbiosome, maison des héros dès le début (ADR 0170)", () => {
  it("une partie neuve la bâtit elle-même, après sa première récolte ; seul le Noyau est déjà là (ADR 0279)", () => {
    const born = createPlayer(1, SEASON, SEASON);
    expect(BIRTH_ORGANELLES).toEqual(["nucleus"]);
    expect(born.organelles.symbiosome).toBe(0);
    expect(BALANCE.organelles.symbiosome.tier).toBe(elementTier("heroes"));
    expect(born.counters.organellesBuilt).toBe(0);
  });

  it("il s'ouvre au même palier que les héros, dans la table unique", () => {
    const heroes = UNLOCKS.find((unlock) => unlock.ui.includes("heroes"))?.tier;
    expect(BALANCE.organelles.symbiosome.tier).toBe(heroes);
  });

  it("chaque niveau au-delà du premier donne de l'attaque à travers le héros d'attaque placé", () => {
    expect(perLevel()).toBe(1);
    expect(heroHousePercent(player(4, LEADING), "attack")).toBe(3 * perLevel());
    expect(heroHousePercent(player(1, LEADING), "attack")).toBe(0);
    expect(heroHousePercent(player(4, LEADING), "defense")).toBe(0);
    const gained =
      modifierPercent(player(4, LEADING), "attack") - modifierPercent(player(1, LEADING), "attack");
    expect(gained).toBe(3 * perLevel());
    const shown = (level: number) => heroSlotBonusIn(player(level, LEADING), "offense");
    const [low, high] = [shown(1)?.hundredths ?? 0, shown(4)?.hundredths ?? 0];
    expect(high - low).toBe(3 * perLevel() * 100);
  });

  it("sans héros d'attaque, il ne donne rien : ni place vide, ni héros gardé en défense", () => {
    expect(heroHousePercent(player(9), "attack")).toBe(0);
    expect(heroHousePercent(player(9, { defense: "heros-archelon" }), "attack")).toBe(0);
  });

  it("son bonus part avec le héros : un second groupe parti sans lui n'en a rien", () => {
    const out: PlayerState = { ...player(9, LEADING), sorties: [LED_HUNT] };
    expect(heroHousePercent(departing(out), "attack")).toBe(0);
    expect(heroHousePercent(ledBy(out, LED_HUNT), "attack")).toBe(8 * perLevel());
  });

  it("un meneur dévoré en route n'apporte plus le bonus de sa maison", () => {
    const eaten = { offense: null, owned: { "heros-archelon": OWNED["heros-archelon"] } };
    const out: PlayerState = { ...player(9, eaten), sorties: [LED_HUNT] };
    expect(heroHousePercent(ledBy(out, LED_HUNT), "attack")).toBe(0);
    expect(modifierPercent(ledBy(out, LED_HUNT), "attack")).toBe(
      modifierPercent(player(1, eaten), "attack"),
    );
  });

  it("il compte dans la part des héros : le plafond de 25 % de l'armée reste vrai", () => {
    const strong = player(19, {
      ...LEADING,
      offense: "heros-megalodon",
      owned: { ...OWNED, "heros-megalodon": { level: 30, stars: 5, experience: 0 } },
    });
    const all = 100 + modifierPercent(strong, "attack");
    const part = heroArmyPercent(strong, "attack");
    expect(part).toBeGreaterThan(0);
    expect(part * 100).toBeLessThanOrEqual(HEROES.maxArmySharePercent * all);
    const higher = {
      ...strong,
      organelles: { ...strong.organelles, symbiosome: 20 },
    };
    expect(heroArmyPercent(higher, "attack")).toBe(part);
  });
});

describe("une partie de la version 34 reçoit son Symbiosome (B-20)", () => {
  it("déjà bâti, il garde son niveau, et rien n'est rendu ni repris", () => {
    const before = JSON.parse(SAVE_V34_COMPANION) as PlayerState;
    const state = deserializeState(SAVE_V34_COMPANION);
    expect(state.organelles).toEqual({ ...before.organelles, spliceosome: 0 });
    expect(state.organelles.symbiosome).toBe(3);
    expect(state.resources).toEqual(before.resources);
    expect(state.contest).toEqual(before.contest);
  });

  it("en chantier vers le niveau 2, le chantier continue", () => {
    const before = JSON.parse(SAVE_V34_TAMING) as PlayerState;
    const state = deserializeState(SAVE_V34_TAMING);
    expect(state.organelles.symbiosome).toBe(1);
    const durationMs = levelDuration(state, "symbiosome", 2);
    expect(state.construction).toEqual({ ...before.construction, durationMs });
    expect(state.undo).toEqual(before.undo);
  });

  it("en chantier vers le niveau 1, il est là, son prix est rendu et la file avance", () => {
    const before = JSON.parse(SAVE_V34_SITE) as PlayerState;
    const state = deserializeState(SAVE_V34_SITE);
    const { buildCost } = BALANCE.organelles.symbiosome;
    expect(before.organelles.symbiosome).toBe(0);
    expect(state.organelles.symbiosome).toBe(1);
    expect(state.presence?.organelles.symbiosome).toBe(1);
    const back = state.resources.bricks - before.resources.bricks;
    expect(back).toBeGreaterThan(0);
    expect(back).toBeLessThanOrEqual(buildCost.bricks * 1_000_000);
    expect(state.resources.sugar).toBeGreaterThan(before.resources.sugar);
    expect(state.construction).toMatchObject({ organelle: "symbiosome", toLevel: 2 });
    expect(state.buildQueue).toEqual(before.buildQueue.slice(1));
  });

  it("le concours ne compte pas le niveau reçu comme une progression", () => {
    const week = BALANCE.contest.calendar.themes.indexOf("power");
    const save = JSON.stringify({ ...JSON.parse(SAVE_V34_SITE), contest: { week, base: 650 } });
    expect(deserializeState(save).contest).toEqual({
      week,
      base: 650 + BALANCE.power.perOrganelleLevel,
    });
  });

  it("une partie figée à la fermeture garde sa fin de saison telle quelle", () => {
    const before = JSON.parse(SAVE_V34_SITE) as PlayerState;
    const now = before.seasonStart + SEASON_DAYS * DAY_MS;
    const state = deserializeState(JSON.stringify({ ...before, now }));
    expect(state.organelles).toEqual({ ...before.organelles, spliceosome: 0 });
    expect(state.resources).toEqual(before.resources);
  });

  it("une fois reçue, la partie se relit telle quelle", () => {
    for (const save of [SAVE_V34_COMPANION, SAVE_V34_TAMING, SAVE_V34_SITE]) {
      const state = deserializeState(save);
      expect(state.version).toBe(SAVE_VERSION);
      expect(deserializeState(serializeState(state))).toEqual(state);
    }
  });
});
