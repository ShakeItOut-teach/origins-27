import { partyOf } from "@o27/core";
import { expect, it } from "vitest";
import { handleOrder, handleState } from "./service";
import type { AttackRow } from "./war";
import { ALICE, CAROL, NOW, id, world } from "./war.fixture";

it("sans la foule, l'allié attend même si dix combats des autres remplissent la file lue", async () => {
  const { repo, war, time, deps, bob0 } = await world();
  const raid = {
    type: "sendRaid",
    rival: `o:${String(bob0.slot)}`,
    party: partyOf({ hunter: 30 }),
  };
  await handleOrder(deps, ALICE, { orderId: id(1), order: raid });
  const [queued] = war.attacks();
  if (queued === undefined) throw new Error("attaque attendue");
  const party = partyOf({ hunter: 5 });
  const help = { type: "reinforceAlly", attack: queued.id, slot: bob0.slot, party };
  await handleOrder(deps, CAROL, { orderId: id(2), order: help });
  const others = Array.from({ length: 10 }, (_, n): AttackRow => {
    return { id: id(100 + n), attacker: "un-autre", defender: "un-tiers", resolveAt: NOW };
  });
  const crowd = (must = false) =>
    must ? Promise.reject(new Error("foule illisible")) : Promise.resolve({ cards: [] });
  const full = { ...deps, crowd, war: { ...war, dueAttacks: () => Promise.resolve(others) } };

  time.now = queued.record.resolveAt - 1;
  expect((await handleState(full, CAROL)).status).toBe("done");
  const before = await repo.load(CAROL);
  time.now = queued.record.resolveAt;
  await expect(handleState(full, CAROL)).rejects.toThrow("attend la foule");
  expect(await repo.load(CAROL)).toEqual(before);
});
