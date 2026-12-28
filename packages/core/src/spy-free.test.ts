import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  applyOrder,
  createPlayer,
  humanCard,
  isAlly,
  nearRivals,
  partyOf,
  partySize,
  visiblePlaces,
  withCrowd,
} from "./index";
import type { PlayerState } from "./index";
import { HOUR, NOW, PREYS, SEASON, ok, player } from "./sorties.fixture";

const refusal = (state: PlayerState, order: Order): string | null => {
  const result = applyOrder(state, order, state.now);
  return result.ok ? null : result.error;
};

const spying = (state: PlayerState): PlayerState => ({
  ...state,
  organelles: { ...state.organelles, receptor: 5 },
  spies: 2,
  spiesAt: state.now,
});

const [simulated] = nearRivals(player()).filter((rival) => !isAlly(player(), rival));
if (simulated === undefined) throw new Error("un rival attendu");
const spy: Order = { type: "spyRival", rival: simulated.id };
const attack: Order = {
  type: "sendRaid",
  rival: simulated.id,
  party: partyOf({ hunter: 1 }),
};

const withHuman = (state: PlayerState): PlayerState => {
  const slot = Number(simulated.id.slice(2));
  const born = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot });
  const card = humanCard({
    ...{ ...born, tier: 9, troops: partyOf({ hunter: 200 }) },
    shieldUntil: NOW + 2 * HOUR,
  });
  return withCrowd(state, { cards: [card] });
};

const hunts = (troops: readonly number[]): PlayerState =>
  troops.reduce(
    (state, hunter, index) =>
      ok(state, { type: "sendHunt", prey: PREYS[index] ?? "", party: partyOf({ hunter }) }),
    spying(player({ troops: partyOf({ hunter: 60 }) })),
  );

const moving = (state: PlayerState): PlayerState => ({
  ...state,
  move: { x: 3, y: 4, startsAt: state.now - 60_000, arrivesAt: state.now + HOUR },
});

const CASES: readonly (readonly [string, PlayerState, string])[] = [
  ["aucune cellule fille", spying(player({ troops: partyOf() })), "noTroops"],
  ["toutes dehors", hunts([60]), "noTroops"],
  ["trois marches, il reste des cellules", hunts([20, 20, 10]), "sortiesFull"],
  ["trois marches, toutes dehors", hunts([20, 20, 20]), "sortiesFull"],
  ["sans énergie", { ...spying(player()), energy: 0, tutorialRewards: ["Attack"] }, "noEnergy"],
  ["pendant un trajet", moving(spying(player())), "moving"],
];

describe("espionner ne demande ni cellule fille, ni marche, ni énergie", () => {
  it.each(CASES)("%s : l'attaque est refusée, l'espionnage part", (_name, state, why) => {
    expect(refusal(state, attack)).toBe(why);
    const spied = ok(state, spy);
    expect(spied.spies).toBe(state.spies - 1);
    expect(spied.spiedUntil[simulated.id]).toBeGreaterThan(state.now);
    expect(spied.troops).toEqual(state.troops);
    expect(spied.sorties).toEqual(state.sorties);
    expect(spied.energy).toBe(state.energy);
  });

  it.each(CASES)("%s : de même contre un vrai joueur sous bouclier", (_name, alone) => {
    const state = withHuman(alone);
    expect(nearRivals(state).find((rival) => rival.id === simulated.id)?.human).toBe(true);
    expect(refusal(state, attack)).not.toBeNull();
    const spied = ok(state, spy);
    expect(spied.spies).toBe(state.spies - 1);
    expect(spied.sorties).toEqual(state.sorties);
  });

  it("les trois marches prises et l'armée vide sont bien celles des essais", () => {
    const full = hunts([20, 20, 20]);
    expect(full.sorties).toHaveLength(BALANCE.sorties.places);
    expect(partySize(full.troops)).toBe(0);
    expect(
      refusal(full, { type: "sendExpedition", place: visiblePlaces(27, 4)[0]?.id ?? "" }),
    ).toBe("sortiesFull");
  });

  it("une marche déjà en route vers ce rival n'empêche pas de l'espionner", () => {
    const sent = ok(spying(player()), attack);
    expect(refusal(sent, attack)).toBe("sameTarget");
    expect(ok(sent, spy).spies).toBe(1);
  });
});
