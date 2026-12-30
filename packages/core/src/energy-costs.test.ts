import { BALANCE, energyShown } from "@o27/data";
import { describe, expect, it } from "vitest";
import { applyOrder, isAlly, nearRivals, partyOf } from "./index";
import type { PlayerState } from "./index";
import { reachablePredators } from "./predators";
import { PREYS, ok, player } from "./sorties.fixture";
import { NOW, pair, send } from "./versus.fixture";

const PARTY = partyOf({ hunter: 5 });
const paid = (before: PlayerState, after: PlayerState): number =>
  energyShown(before.energy - after.energy);

describe("ce que coûte chaque sortie, en points (ADR 0272)", () => {
  const seasoned = player({ firstRaidDone: true });

  it("une chasse coûte un demi-point, proche ou lointaine", () => {
    expect(PREYS.length).toBe(3);
    for (const prey of PREYS) {
      const away = ok(seasoned, { type: "sendHunt", prey, party: PARTY });
      expect(paid(seasoned, away), prey).toBe(0.5);
    }
  });

  it("un demi-point suffit pour chasser ; à zéro, l'ordre est refusé", () => {
    const order = { type: "sendHunt", prey: PREYS[0] ?? "", party: PARTY } as const;
    expect(ok({ ...seasoned, energy: 1 }, order).energy).toBe(0);
    expect(applyOrder({ ...seasoned, energy: 0 }, order, seasoned.now)).toMatchObject({
      error: "noEnergy",
    });
  });

  it("une attaque coûte un point, contre un Spécimen comme contre un humain", () => {
    const rival = nearRivals(seasoned).find((one) => !isAlly(seasoned, one));
    const raid = { type: "sendRaid", rival: rival?.id ?? "", party: PARTY } as const;
    expect(paid(seasoned, ok(seasoned, raid))).toBe(1);
    const { a, d } = pair();
    const sent = send(a, d, 10);
    if (!sent.ok) throw new Error(sent.error);
    expect(paid(a, sent.state)).toBe(1);
    expect(send({ ...a, energy: 1, energyAt: NOW }, d, 10)).toMatchObject({ error: "noEnergy" });
  });

  it("la première attaque de la saison reste offerte", () => {
    const fresh = player({ firstRaidDone: false, energy: 0 });
    const rival = nearRivals(fresh).find((one) => !isAlly(fresh, one));
    const away = ok(fresh, { type: "sendRaid", rival: rival?.id ?? "", party: PARTY });
    expect(away.energy).toBe(0);
  });

  it("un prédateur de l'océan coûte toujours deux points", () => {
    const [predator] = reachablePredators(seasoned);
    if (predator === undefined) throw new Error("prédateur attendu");
    const order = { type: "huntPredator", predator: predator.id, party: PARTY } as const;
    expect(paid(seasoned, ok(seasoned, order))).toBe(2);
  });

  it("une chasse rappelée rend son demi-point, sans dépasser la jauge", () => {
    const order = { type: "sendHunt", prey: PREYS[0] ?? "", party: PARTY } as const;
    const low = { ...seasoned, energy: 7 };
    expect(ok(ok(low, order), { type: "cancelHunt" }).energy).toBe(7);
    const nearly = { ...ok(seasoned, order), energy: BALANCE.energy.max };
    expect(ok(nearly, { type: "cancelHunt" }).energy).toBe(BALANCE.energy.max);
  });
});
