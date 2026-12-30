import { partyOf } from "@o27/core";
import { expect, it, vi } from "vitest";
import { handleOrder, handleState } from "./service";
import type { AttackRow } from "./war";
import { ALICE, CAROL, NOW, id, stateOf, world } from "./war.fixture";

async function helped() {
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
  return { repo, war, time, deps, queued };
}

it("sans la foule, l'allié attend même si dix combats des autres remplissent la file lue", async () => {
  const { repo, war, time, deps, queued } = await helped();
  const others = Array.from({ length: 10 }, (_, n): AttackRow => {
    const row = { id: id(100 + n), attacker: "un-autre", defender: "un-tiers" };
    return { ...row, resolveAt: NOW, friends: false };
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

it.each(["findAttack", "load"])(
  "sans la foule ni la lecture de contrôle, l'allié en renfort attend aussi (%s)",
  async (broken) => {
    const { repo, war, time, deps, queued } = await helped();
    const arrivesAt = (await stateOf(repo, CAROL)).escort?.arrivesAt ?? 0;
    time.now = Math.max(queued.record.resolveAt, arrivesAt + 12 * 3_600_000) + 1000;
    const before = await repo.load(CAROL);
    const cut = new Error("coupure");
    const crowd = vi.fn(() => Promise.resolve({ cards: [] }));
    crowd.mockRejectedValueOnce(new Error("foule illisible"));
    const load = vi.fn((one: string) => repo.load(one));
    const findAttack = vi.fn((one: string) => war.findAttack(one));
    if (broken === "load") load.mockRejectedValueOnce(cut);
    else findAttack.mockRejectedValueOnce(cut);
    const logs: unknown[] = [];
    const log = (error: unknown) => logs.push(error);
    const down = { ...deps, crowd, log, repo: { ...repo, load }, war: { ...war, findAttack } };

    await expect(handleState(down, CAROL)).rejects.toThrow("attend la foule");
    expect(logs).toEqual([cut]);
    expect(await repo.load(CAROL)).toEqual(before);
    expect((await handleState(deps, CAROL)).status).toBe("done");
    expect(war.attacks()[0]).toMatchObject({ status: "resolved", summary: { helpers: 1 } });
  },
);
