import type { HeroId, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { heroSide } from "./battle-hero";
import {
  advance,
  deserializeState,
  isAlly,
  modifierPercent,
  nearRivals,
  reachablePredators,
  partyOf,
  serializeState,
  sortieTo,
} from "./index";
import type { BattleSide, Hunt, PlayerState } from "./index";
import { SAVE_V37 } from "./saves-heros.fixture";
import { ATTACKER as LEADER, HOUR, NOW, OTHER, OWNED, PREYS, led, ok } from "./sorties.fixture";

type Raw = Record<string, unknown>;

const BIG = partyOf({ hunter: 150, armored: 150, swift: 150 });
const FEW = partyOf({ hunter: 1 });

const player = (offense: HeroId | null): PlayerState => ({
  ...led(offense),
  troops: partyOf({ hunter: 500, armored: 500, swift: 500 }),
});

const prey = (index: number): string => PREYS[index] ?? "";
const hunt = (index: number, party = BIG): Order => ({
  type: "sendHunt",
  prey: prey(index),
  party,
});

function huntTo(state: PlayerState, target: string): Hunt {
  const sortie = sortieTo(state, target);
  if (sortie?.type !== "hunt") throw new Error("chasse attendue");
  return sortie;
}

function camps(state: PlayerState, target: string): Record<"attacker" | "defender", BattleSide> {
  const home = advance(state, huntTo(state, target).returnsAt).state;
  const battle = home.reports.find((report) => report.who === target)?.battle;
  if (battle === undefined) throw new Error("rapport détaillé attendu");
  return battle;
}

function edited(state: PlayerState, change: (sortie: Raw) => Raw): string {
  const raw = JSON.parse(serializeState(state)) as { sorties: Raw[] };
  return JSON.stringify({ ...raw, sorties: raw.sorties.map(change) });
}

describe("le héros d'une chasse, dans son rapport (ADR 0190)", () => {
  it.each([
    ["gagnée", BIG, true],
    ["perdue", FEW, false],
  ])("chasse %s : le rapport nomme celui qui l'a menée, comme une attaque", (_name, party, won) => {
    const state = player(LEADER);
    const sent = ok(state, hunt(0, party));
    const percent =
      modifierPercent(state, "attack") -
      modifierPercent({ ...state, heroes: { ...state.heroes, offense: null } }, "attack");
    expect(percent).toBeGreaterThan(0);
    const { attacker, defender } = camps(sent, prey(0));
    expect(attacker.hero).toMatchObject({ hero: LEADER, level: 10, stars: 2, percent });
    expect(attacker.hero).toEqual(heroSide(state, "offense").hero);
    expect(attacker.noHero).toBeUndefined();
    expect(defender).not.toHaveProperty("hero");
    expect(attacker.total > defender.total).toBe(won);
    const rival = nearRivals(state).find((one) => !isAlly(state, one))?.id ?? "";
    const raid = sortieTo(ok(state, { type: "sendRaid", rival, party }), rival);
    expect(raid).toMatchObject({ hero: attacker.hero });
  });

  it("changé et monté en route : le rapport garde celui du départ, à son niveau d'alors", () => {
    const sent = ok(player(LEADER), hunt(0));
    const owned = { [LEADER]: { ...OWNED, level: 20, stars: 5 }, [OTHER]: OWNED };
    const swapped = { ...sent, heroes: { ...sent.heroes, owned, offense: OTHER } };
    expect(camps(swapped, prey(0)).attacker.hero).toMatchObject({
      hero: LEADER,
      level: 10,
      stars: 2,
    });
  });

  it("partie sans héros, elle le dit, même si un héros prend la place pendant le trajet", () => {
    const sent = ok(player(null), hunt(0));
    const placed = { ...sent, heroes: { ...sent.heroes, offense: LEADER } };
    const { attacker } = camps(placed, prey(0));
    expect(attacker.hero).toBeUndefined();
    expect(attacker.noHero).toBe(true);
  });

  it("la deuxième chasse part sans le héros déjà dehors, et son rapport le dit", () => {
    const sent = ok(ok(player(LEADER), hunt(0)), hunt(1));
    expect(huntTo(sent, prey(0)).hero?.hero).toBe(LEADER);
    expect(huntTo(sent, prey(1)).hero).toBeUndefined();
    expect(camps(sent, prey(1)).attacker.noHero).toBe(true);
    const alone = ok(player(null), hunt(1));
    expect(huntTo(sent, prey(1)).power).toBe(huntTo(alone, prey(1)).power);
  });

  it("un grand prédateur chassé garde aussi son héros", () => {
    const met = Array.from({ length: 48 }, (_, hours) => {
      const state = { ...player(LEADER), now: NOW + hours * HOUR };
      return { state, predator: reachablePredators(state)[0]?.id };
    }).find(({ predator }) => predator !== undefined);
    if (met?.predator === undefined) throw new Error("prédateur attendu");
    const { state, predator } = met;
    const sent = ok(state, { type: "huntPredator", predator, party: BIG });
    expect(huntTo(sent, predator).hero).toEqual(heroSide(state, "offense").hero);
  });
});

describe("le héros d'une chasse, dans la sauvegarde (B-20, C-16)", () => {
  it("la chasse en route puis son rapport se relisent et se réécrivent à l'identique", () => {
    for (const offense of [LEADER, null]) {
      const sent = ok(player(offense), hunt(0));
      const home = advance(sent, huntTo(sent, prey(0)).returnsAt).state;
      for (const state of [sent, home]) {
        const written = serializeState(state);
        expect(deserializeState(written)).toEqual(state);
        expect(serializeState(deserializeState(written))).toBe(written);
      }
    }
  });

  it("une chasse partie avant : menée, elle ne dit rien ; sans meneur, son rapport dit « Sans héros »", () => {
    const formerly = (offense: HeroId | null): BattleSide => {
      const before = edited(ok(player(offense), hunt(0)), ({ hero, noHero, ...sortie }) => {
        expect(noHero).toBeUndefined();
        expect(hero === undefined).toBe(offense === null);
        return sortie;
      });
      return camps(deserializeState(before), prey(0)).attacker;
    };
    const led = formerly(LEADER);
    expect(led).not.toHaveProperty("hero");
    expect(led).not.toHaveProperty("noHero");
    const alone = formerly(null);
    expect(alone).not.toHaveProperty("hero");
    expect(alone.noHero).toBe(true);
  });

  it("un rapport de chasse d'avant se relit sans rien de plus", () => {
    const hunts = deserializeState(SAVE_V37).reports.filter(
      (report) => report.kind === "hunt" && report.battle !== undefined,
    );
    for (const report of hunts) {
      expect(report.battle?.attacker).not.toHaveProperty("noHero");
      expect(report.battle?.attacker).not.toHaveProperty("hero");
    }
  });

  it("un héros abîmé, ou annoncé présent et absent, est refusé", () => {
    const sent = ok(player(LEADER), hunt(0));
    const home = advance(sent, huntTo(sent, prey(0)).returnsAt).state;
    const heroes: readonly Raw[] = [
      { hero: { hero: "heros-dragon", level: 1, stars: 0, percent: 1 } },
      { hero: { hero: LEADER, level: 0, stars: 0, percent: 1 } },
    ];
    for (const damage of heroes) {
      const trip = edited(sent, (sortie) => ({ ...sortie, ...damage }));
      expect(() => deserializeState(trip)).toThrow(TypeError);
    }
    for (const damage of [...heroes, { noHero: true }, { hero: undefined, noHero: false }]) {
      const raw = JSON.parse(serializeState(home)) as { reports: { battle: { attacker: Raw } }[] };
      const [report, ...rest] = raw.reports;
      if (report === undefined) throw new Error("rapport attendu");
      const attacker = { ...report.battle.attacker, ...damage };
      const reports = [{ ...report, battle: { ...report.battle, attacker } }, ...rest];
      expect(() => deserializeState(JSON.stringify({ ...raw, reports }))).toThrow(TypeError);
    }
  });
});
