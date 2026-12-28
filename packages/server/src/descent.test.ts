import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { describeOrder } from "./community";
import { handleOrder, handleState } from "./service";
import { ALICE, AS_BORN, BOB, NOW, SEASON, id, stateOf, world } from "./war.fixture";

describe("redescendre d'une zone, jugé par le serveur (ADR 0243)", () => {
  const above = (state: PlayerState): PlayerState => ({ ...state, zone: 1 });

  it("accepté, puis rejoué sans effet ; refusé dans les abysses", async () => {
    const { repo, deps } = await world(SEASON, null, { alice: AS_BORN, bob: above });
    const body = { orderId: id(1), order: { type: "descend", zone: 0 } };
    for (let turn = 0; turn < 2; turn += 1) {
      const reply = await handleOrder(deps, BOB, body);
      expect(reply.status === "done" && reply.outcome.ok).toBe(true);
      expect((await stateOf(repo, BOB)).zone).toBe(0);
    }
    const deeper = await handleOrder(deps, BOB, { ...body, orderId: id(2) });
    expect(deeper.status === "done" && deeper.outcome).toEqual({ ok: false, error: "deepest" });
    expect(describeOrder(BOB, NOW, body, deeper)).toMatchObject({
      type: "descend",
      ok: false,
      error: "deepest",
    });
  });

  it("deux appareils visent la même zone : le second est refusé, on ne descend qu'une fois", async () => {
    const { repo, deps } = await world(SEASON, null, {
      alice: AS_BORN,
      bob: (state: PlayerState) => ({ ...state, zone: 2 }),
    });
    const order = { type: "descend", zone: 1 };
    const first = await handleOrder(deps, BOB, { orderId: id(1), order });
    expect(first.status === "done" && first.outcome.ok).toBe(true);
    const late = await handleOrder(deps, BOB, { orderId: id(2), order });
    expect(late.status === "done" && late.outcome).toEqual({ ok: false, error: "otherZone" });
    expect((await stateOf(repo, BOB)).zone).toBe(1);
    const blind = await handleOrder(deps, BOB, { orderId: id(3), order: { type: "descend" } });
    expect(blind.status).toBe("invalid");
  });

  it("un vrai joueur attaque : refusé ; le combat joué, accepté", async () => {
    const { repo, war, time, deps, bob0 } = await world(SEASON, null, {
      alice: above,
      bob: above,
    });
    const sent = await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    expect(sent.status === "done" && sent.outcome).toMatchObject({ ok: true });
    const queued = war.attacks()[0];
    if (queued === undefined) throw new Error("attaque attendue");
    const refused = await handleOrder(deps, BOB, {
      orderId: id(2),
      order: { type: "descend", zone: 0 },
    });
    expect(refused.status === "done" && refused.outcome).toEqual({
      ok: false,
      error: "underAttack",
    });
    time.now = queued.record.resolveAt + 1000;
    expect((await handleState(deps, BOB)).status).toBe("done");
    const gone = await handleOrder(deps, BOB, {
      orderId: id(3),
      order: { type: "descend", zone: 0 },
    });
    expect(gone.status === "done" && gone.outcome.ok).toBe(true);
    expect((await stateOf(repo, BOB)).zone).toBe(0);
  });

  it("l'attaquant redescend pendant son attaque : ses cellules sont dehors, c'est refusé", async () => {
    const { deps, bob0 } = await world(SEASON, null, { alice: above, bob: AS_BORN });
    await handleOrder(deps, ALICE, {
      orderId: id(1),
      order: { type: "sendRaid", rival: `o:${String(bob0.slot)}`, party: partyOf({ hunter: 60 }) },
    });
    const refused = await handleOrder(deps, ALICE, {
      orderId: id(2),
      order: { type: "descend", zone: 0 },
    });
    expect(refused.status === "done" && refused.outcome).toEqual({ ok: false, error: "busy" });
  });
});
