import { contestBoard, contestProgress, humanCard, partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import { handleOrder, handleState } from "./service";
import { ALICE, BOB, id, stateOf, world } from "./war.fixture";

const SPECIMEN = 1000;

const slayer = (state: PlayerState): PlayerState => ({
  ...state,
  contest: { week: 2, base: 0, wins: { specimens: [SPECIMEN], humans: {} } },
});

async function fought({ friends = false, sent = 60, guards = 10 } = {}) {
  const dress = {
    alice: (state: PlayerState) => ({ ...slayer(state), troops: partyOf({ hunter: sent }) }),
    bob: (state: PlayerState) => ({ ...slayer(state), troops: partyOf({ hunter: guards }) }),
  };
  const { deps, repo, war, time, alice0, bob0 } = await world(undefined, null, dress);
  if (friends) war.befriend(BOB, ALICE);
  const rival = `o:${String(bob0.slot)}`;
  const raid: Order = { type: "sendRaid", rival, party: partyOf({ hunter: sent }) };
  const body = { orderId: id(1), order: raid };
  expect(await handleOrder(deps, ALICE, body)).toMatchObject({ outcome: { ok: true } });
  const sortie = (await stateOf(repo, ALICE)).sorties.find((one) => one.type === "raid");
  if (sortie?.type !== "raid") throw new Error("attaque attendue");
  time.now = sortie.resolveAt;
  await handleState(deps, BOB);
  const beforeReturn = await stateOf(repo, ALICE);
  time.now = sortie.returnsAt;
  await Promise.all([handleState(deps, ALICE), handleState(deps, ALICE)]);
  await handleOrder(deps, ALICE, body);
  return {
    ...{ beforeReturn, rival, home: `o:${String(alice0.slot)}` },
    ...{ alice: await stateOf(repo, ALICE), bob: await stateOf(repo, BOB) },
  };
}

describe("le meilleur tueur entre humains, joué par le serveur (ADR 0271)", () => {
  it("l'attaque gagnée compte à son retour, une seule fois, même demandée deux fois ensemble", async () => {
    const { beforeReturn, alice, bob, rival } = await fought();
    expect(contestProgress(beforeReturn)).toBe(SPECIMEN);
    const { specimens, humans } = alice.contest?.wins ?? { specimens: [], humans: {} };
    expect(specimens).toEqual([SPECIMEN]);
    expect(Object.keys(humans)).toEqual([`attack:${rival}`]);
    const [force = 0] = Object.values(humans);
    expect(force).toBeGreaterThan(0);
    expect(contestProgress(alice)).toBe(SPECIMEN + force);
    expect(contestBoard(alice)?.mine.score).toBe(SPECIMEN + force);
    expect(humanCard(alice).contest).toBe(SPECIMEN + force);
    expect(contestProgress(bob)).toBe(SPECIMEN);
  });

  it("l'attaque repoussée compte pour qui se défend, rien pour l'attaquant", async () => {
    const { alice, bob, home } = await fought({ sent: 60, guards: 4000 });
    expect(contestProgress(alice)).toBe(SPECIMEN);
    expect(Object.keys(bob.contest?.wins?.humans ?? {})).toEqual([`defense:${home}`]);
    expect(contestProgress(bob)).toBeGreaterThan(SPECIMEN);
  });

  it("entre amis, rien ne compte, d'aucun côté", async () => {
    for (const guards of [10, 4000]) {
      const { alice, bob } = await fought({ friends: true, guards });
      expect(contestProgress(alice)).toBe(SPECIMEN);
      expect(contestProgress(bob)).toBe(SPECIMEN);
    }
  });
});
