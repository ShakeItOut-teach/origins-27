// La mesure de la réserve de départ (règle C-17, ADR 0141) : les retours des jours 1 à 10 où un
// stock dépasse la réserve ordinaire, et ceux du jour 11 où il dépasse le plafond, sans le joueur.
import { DAY_MS, MICRO, capacity, createPlayer, serializeState, summarizeAbsence } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { reserveMeasures } from "./reserveMeasure";
import { START, setup } from "./router-setup";
import type { StateReply } from "./service";

const HOUR = 3_600_000;
const LAST = BALANCE.startReserve.lastDay;

/** Un joueur au jour demandé, à midi, sa Centrale au niveau 3, avec ce stock de sucre (en unités). */
function on(day: number, sugar: number): PlayerState {
  const now = START + (day - 1) * DAY_MS + 12 * HOUR;
  const base = createPlayer(42, START, now, { worldSeed: 27, slot: 0 });
  return {
    ...base,
    organelles: { ...base.organelles, mitochondrion: 3 },
    resources: { ...base.resources, sugar: sugar * MICRO },
  };
}

/** La réserve ordinaire de sucre : le plafond du même joueur une fois la réserve de départ finie. */
function ordinarySugar(state: PlayerState): number {
  return capacity({ ...state, now: START + LAST * DAY_MS }, "sugar") / MICRO;
}

const visit = (state: PlayerState, created = false): StateReply => ({
  status: "done",
  state,
  absence: summarizeAbsence(state, state),
  created,
});

describe("la mesure de la réserve de départ", () => {
  it("la réserve de départ dépasse bien la réserve ordinaire : le test a un sens", () => {
    const early = on(1, 0);
    expect(capacity(early, "sugar") / MICRO).toBeGreaterThan(ordinarySugar(early));
  });

  it("un retour des jours 1 à 10 compte ; s'il passe la réserve ordinaire, il compte aussi à part", () => {
    for (const day of [1, LAST]) {
      const state = on(day, 0);
      const ordinary = ordinarySugar(state);
      expect(reserveMeasures(visit(on(day, ordinary)))).toEqual([
        { measure: "early:returns", amount: 0 },
      ]);
      expect(reserveMeasures(visit(on(day, ordinary + 1)))).toEqual([
        { measure: "early:returns", amount: 0 },
        { measure: "early:above", amount: 1 },
      ]);
    }
  });

  it("au jour 11, un retour compte ; s'il passe le plafond, il compte aussi à part", () => {
    const day = LAST + 1;
    const ceiling = capacity(on(day, 0), "sugar") / MICRO;
    expect(reserveMeasures(visit(on(day, ceiling)))).toEqual([
      { measure: "dayEleven:returns", amount: 0 },
    ]);
    expect(reserveMeasures(visit(on(day, ceiling + 1)))).toEqual([
      { measure: "dayEleven:returns", amount: 0 },
      { measure: "dayEleven:above", amount: 1 },
    ]);
  });

  it("la quantité dit combien de ressources dépassent", () => {
    const state = on(2, 0);
    const over = (id: "sugar" | "bricks") =>
      capacity({ ...state, now: START + LAST * DAY_MS }, id) + MICRO;
    const both = {
      ...state,
      resources: { ...state.resources, sugar: over("sugar"), bricks: over("bricks") },
    };
    expect(reserveMeasures(visit(both))).toEqual([
      { measure: "early:returns", amount: 0 },
      { measure: "early:above", amount: 2 },
    ]);
  });

  it("rien après le jour 11, rien pour une partie qui vient de naître, rien d'une visite refusée", () => {
    expect(reserveMeasures(visit(on(LAST + 2, 1_000_000)))).toEqual([]);
    expect(reserveMeasures(visit(on(1, 1_000_000), true))).toEqual([]);
    expect(reserveMeasures({ status: "closed" })).toEqual([]);
    expect(reserveMeasures({ status: "busy" })).toEqual([]);
  });

  it("chaque nom possible passe le contrôle de la base (`noter_reserve`)", () => {
    // La même forme que la contrainte de `mesures_reserve` (migration 20261219000002).
    const shape = /^[a-zA-Z]{1,20}(:[a-zA-Z]{1,20}){0,2}$/;
    for (const name of ["early:returns", "early:above", "dayEleven:returns", "dayEleven:above"]) {
      expect(name, name).toMatch(shape);
    }
  });
});

describe("la mesure de la réserve de départ passe par le serveur", () => {
  it("une visite du jour 4 au stock au-dessus de la réserve ordinaire est notée, sans le joueur", async () => {
    const t = setup();
    const state = on(4, 0);
    t.time.now = state.now;
    const full = { ...state, resources: { ...state.resources, sugar: capacity(state, "sugar") } };
    t.states.set("10000000-0000-4000-8000-000000000001", {
      etat: JSON.parse(serializeState(full)) as unknown,
      version: 1,
    });
    const reply = await t.post("etat", {});
    expect(reply.body).toMatchObject({ status: "done" });
    await t.settle();
    expect(t.db.argsOf("noter_reserve")).toEqual([
      { p_saison: 1, p_mesure: "early:returns", p_quantite: 0 },
      { p_saison: 1, p_mesure: "early:above", p_quantite: 1 },
    ]);
  });

  it("la première visite, qui fait naître la partie, n'est pas un retour", async () => {
    const t = setup();
    t.time.now = START + HOUR;
    t.states.clear();
    await t.post("etat", {});
    await t.settle();
    expect(t.db.argsOf("noter_reserve")).toEqual([]);
  });
});
