import { deserializeState, partyOf, serializeState, sortieArrival } from "@o27/core";
import type { PlayerState, Sortie } from "@o27/core";
import { describe, expect, it } from "vitest";
import { cutTrips } from "./cutTrips";
import type { CutTrip } from "./cutTrips";
import { hunt, PARTY, raid, sent, trip, troopPlayer } from "./sorties.fixture";

function only(state: PlayerState, now = state.now): CutTrip {
  const [found] = cutTrips({ ...state, now });
  if (found === undefined) throw new Error("trajet attendu");
  return found;
}

function first(state: PlayerState): Sortie {
  const [out] = state.sorties;
  if (out === undefined) throw new Error("sortie attendue");
  return out;
}

const LOSSES = partyOf({ hunter: 5, swift: 15 });
const HAUL = { sugar: 2_000_000, bricks: 7_000_000, proteins: 0 };

function fought(state: PlayerState, won: boolean): PlayerState {
  const outcome = { won, struck: true, losses: LOSSES };
  const sorties = state.sorties.map((out) =>
    out.type === "raid" ? { ...out, ...HAUL, outcome } : out,
  );
  return { ...state, sorties };
}

describe("les heures d'un trajet", () => {
  it("viennent du moteur, sans rien y changer", () => {
    const state = sent(troopPlayer(), hunt(0));
    const out = first(state);
    if (out.type !== "hunt") throw new Error("chasse attendue");
    expect(only(state).times).toEqual({
      startedAt: out.startedAt,
      arrivesAt: out.arrivesAt,
      leavesAt: out.resolveAt,
      returnsAt: out.returnsAt,
      cancelled: false,
    });
  });

  it("une récolte repart dès qu'elle arrive, à mi-temps", () => {
    const state = sent(troopPlayer(), trip(0));
    const { times } = only(state);
    expect(times.arrivesAt).toBe(sortieArrival(first(state)));
    expect(times.leavesAt).toBe(times.arrivesAt);
  });

  it("une récolte rappelée fait demi-tour là où elle était", () => {
    const state = sent(troopPlayer(), trip(0));
    const { startedAt, returnsAt } = first(state);
    for (const part of [0.1, 0.3, 0.49, 0.6, 0.9]) {
      const now = Math.round(startedAt + part * (returnsAt - startedAt));
      const before = { ...state, now };
      const recalled = deserializeState(serializeState(sent(before, { type: "cancelExpedition" })));
      expect(recalled.now).toBe(now);
      expect(Math.abs(only(recalled).reach - only(before).reach)).toBeLessThan(0.01);
      const home = first(recalled).returnsAt;
      expect(only(recalled, now + (home - now) / 2).reach).toBeLessThan(only(before).reach);
    }
  });

  it("un duel qui attend le serveur reste sur sa cible, sans heure de retour", () => {
    const state = sent(troopPlayer(), raid(0));
    const sorties = state.sorties.map((out) => (out.type === "raid" ? { ...out, versus: 5 } : out));
    const out = first(state);
    if (out.type !== "raid") throw new Error("attaque attendue");
    const waiting = only({ ...state, sorties }, out.resolveAt + 60_000);
    expect(waiting).toMatchObject({ phase: "fight", times: { leavesAt: Infinity } });
  });
});

describe("qui rentre, et avec quoi", () => {
  it("tout le groupe tant que le combat n'est pas joué", () => {
    const seen = only(sent(troopPlayer(), hunt(0)));
    expect(seen).toMatchObject({ party: PARTY, left: null, load: null });
  });

  it("après une victoire : les survivantes, chargées de ce qu'elles ramènent le plus", () => {
    const seen = only(fought(sent(troopPlayer(), raid(0)), true));
    expect(seen.load).toBe("bricks");
    expect(seen.left).toMatchObject({ hunter: 10, armored: 15, swift: 0 });
  });

  it("après une défaite : les survivantes, à vide", () => {
    expect(only(fought(sent(troopPlayer(), raid(0)), false)).load).toBeNull();
  });

  it("une récolte rapporte la ressource de son lieu ; rappelée, rien", () => {
    const state = sent(troopPlayer(), trip(0));
    expect(only(state)).toMatchObject({ party: null });
    expect(only(state).load).not.toBeNull();
    const sorties = state.sorties.map((out) => ({ ...out, cancelled: true }));
    expect(only({ ...state, sorties }).load).toBeNull();
  });
});
