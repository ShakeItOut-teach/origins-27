import { describe, expect, it } from "vitest";
import { advance, applyOrder, deserializeState, serializeState } from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V50 } from "./saves-debut-sans-attente.fixture";
import { SAVE_V51 } from "./saves-essences.fixture";
import { SAVE_V49 } from "./saves-ligue.fixture";

const ESSENCES = {
  followed: "heros-mosasaure",
  waiting: 2,
  day: 10,
  paid: { revenge: 1, newFoe: 2 },
  attackers: { "o:12@1800700000000": 1800780000000, "o:98": 1800779000000 },
  repelled: ["o:98"],
  formed: ["heros-mosasaure"],
};

interface Save {
  readonly heroes: { readonly essences?: object };
  readonly sorties: readonly Readonly<Record<string, unknown>>[];
  readonly reports: readonly Readonly<Record<string, unknown>>[];
}
const V51 = JSON.parse(SAVE_V51) as Save;
const opened = (save: object) => deserializeState(JSON.stringify(save));

describe("l'exemple figé de la version 51 : les essences du combat (B-20, ADR 0256)", () => {
  it("se relit, prend la durée de son chantier, et rien d'autre ne change", () => {
    const state = deserializeState(SAVE_V51);
    expect(state.heroes.essences).toEqual(ESSENCES);
    const raid = state.sorties.find((sortie) => sortie.type === "raid");
    const foe = "o:98@1800700000000";
    expect(raid).toMatchObject({ avenges: 1800779000000, friend: true, foe });
    expect(state.reports[0]?.essences).toEqual({
      hero: "heros-mosasaure",
      gains: { revenge: 4, newFoe: 2 },
      waiting: 1,
    });
    expect(state.construction?.durationMs).toBe(168_075);
    expect(serializeState(state)).toBe(renumbered(SAVE_V51, 51));
  });

  it("une partie d'avant ne change que de numéro (C-16)", () => {
    expect(serializeState(deserializeState(SAVE_V49))).toBe(renumbered(SAVE_V49, 49));
    expect(serializeState(deserializeState(SAVE_V50))).toBe(renumbered(SAVE_V50, 50));
  });

  it("une partie d'avant n'a ni héros suivi, ni essences, même si le champ y traîne", () => {
    for (const version of [49, 50]) {
      const state = opened({ ...V51, version });
      expect(state.heroes.essences).toBeUndefined();
    }
  });

  it("la partie relue continue : choisir un héros verse ce qui attendait", () => {
    const state = deserializeState(SAVE_V51);
    const step = applyOrder(state, { type: "followHero", hero: "heros-liopleurodon" }, state.now);
    if (!step.ok) throw new Error(step.error);
    const cells = (one: typeof state) => one.heroes.cells["heros-liopleurodon"];
    expect(cells(step.state)).toBe(cells(state) + 2);
    expect(step.state.heroes.essences).toMatchObject({ waiting: 0 });
    expect(() => advance(state, state.now + 86_400_000)).not.toThrow();
  });

  it("refuse une forme abîmée", () => {
    const { heroes, sorties, reports } = V51;
    const bad = [
      ...[
        { followed: "heros-dragon" },
        { waiting: -1 },
        { day: 1.5 },
        { paid: { gift: 1 } },
        { paid: { revenge: 0 } },
        { paid: null },
        { attackers: [] },
        { attackers: { "o:1": "hier" } },
        { attackers: { "": 1 } },
        { repelled: "o:1" },
        { repelled: ["o:2", "o:1"] },
        { repelled: ["o:1", "o:1"] },
        { repelled: [1] },
        { formed: undefined },
        { formed: ["heros-dragon"] },
        { formed: ["heros-mosasaure", "heros-ammonite"] },
        { formed: ["heros-mosasaure", "heros-mosasaure"] },
      ].map((more) => ({ heroes: { ...heroes, essences: { ...ESSENCES, ...more } } })),
      { heroes: { ...heroes, essences: null } },
      ...[{ avenges: -1 }, { friend: false }, { foe: "" }, { foe: 3 }].map((more) => ({
        sorties: sorties.map((sortie) =>
          sortie.type === "raid" ? { ...sortie, ...more } : sortie,
        ),
      })),
      ...[
        null,
        { hero: "heros-dragon", gains: { revenge: 4 }, waiting: 0 },
        { hero: null, gains: {}, waiting: 0 },
        { hero: null, gains: { revenge: 4 } },
      ].map((essences) => ({
        reports: reports.map((report, index) => (index === 0 ? { ...report, essences } : report)),
      })),
    ];
    for (const more of bad) {
      expect(() => opened({ ...V51, ...more }), JSON.stringify(more).slice(-120)).toThrow(
        TypeError,
      );
    }
  });
});
