import {
  cellDistance,
  oceanRivals,
  organismZone,
  partyOf,
  playerCell,
  raidOffer,
  rankOf,
  seasonDay,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { handleOrder, handleState } from "./service";
import { ALICE, BOB, id, stateOf, world } from "./war.fixture";

const inZone =
  (zone: number) =>
  (state: PlayerState): PlayerState => ({ ...state, zone });

const attack = (target: PlayerState) => ({
  type: "sendRaid" as const,
  rival: `o:${String(target.slot)}`,
  party: partyOf({ hunter: 60 }),
});

describe("le serveur attaque un joueur là où il est vraiment", () => {
  it("la durée du trajet et le rapport partent des deux vraies cases", async () => {
    const { repo, war, time, deps } = await world(undefined, null, {
      alice: inZone(1),
      bob: inZone(1),
    });
    const alice = await stateOf(repo, ALICE);
    const bob = await stateOf(repo, BOB);
    expect(organismZone(rankOf(bob.worldSeed, bob.slot), seasonDay(bob, time.now))).toBe(0);
    const sent = await handleOrder(deps, ALICE, { orderId: id(1), order: attack(bob) });
    expect(sent).toMatchObject({ status: "done", outcome: { ok: true } });
    const record = war.attacks()[0]?.record;
    if (record === undefined) throw new Error("attaque attendue");
    const distance = cellDistance(playerCell(alice), playerCell(bob));
    const steps = Math.max(1, Math.ceil(distance / BALANCE.ocean.cellsPerStep));
    const [anyone] = oceanRivals(alice);
    if (anyone === undefined) throw new Error("voisin attendu");
    const { durationMs } = raidOffer(alice, { ...anyone, steps }, alice.now);
    const trip = durationMs - BALANCE.hunt.strikeWindowSeconds * 1000;
    expect(record.arrivesAt - record.startedAt).toBe(trip / 2);
    time.now = record.resolveAt + 1000;
    await handleState(deps, BOB);
    const { reports } = await stateOf(repo, BOB);
    expect(reports.find(({ kind }) => kind === "defense")?.battle?.foeAt).toEqual(
      playerCell(alice),
    );
  });

  it("un joueur monté plus haut ne s'attaque ni ne s'espionne d'en bas, et rien n'est dépensé", async () => {
    const { repo, war, deps } = await world(undefined, null, {
      alice: inZone(0),
      bob: inZone(1),
    });
    const alice = await stateOf(repo, ALICE);
    const bob = await stateOf(repo, BOB);
    const orders = [attack(bob), { type: "spyRival" as const, rival: attack(bob).rival }];
    for (const [index, order] of orders.entries()) {
      const reply = await handleOrder(deps, ALICE, { orderId: id(index + 1), order });
      expect(reply).toMatchObject({
        status: "done",
        outcome: { ok: false, error: "unknownRival" },
      });
    }
    const after = await stateOf(repo, ALICE);
    expect(after.troops).toEqual(alice.troops);
    expect(after.spies).toBe(alice.spies);
    expect(war.attacks()).toHaveLength(0);
  });

  it("une attaque déjà en route vers un joueur désormais hors d'atteinte se joue à son heure", async () => {
    const { repo, war, time, deps, bob0 } = await world();
    await handleOrder(deps, ALICE, { orderId: id(1), order: attack(bob0) });
    const record = war.attacks()[0]?.record;
    if (record === undefined) throw new Error("attaque attendue");
    const stored = await repo.load(BOB);
    if (stored === null) throw new Error("partie attendue");
    const before = JSON.parse(stored.state) as Record<string, unknown>;
    await repo.commit({
      playerId: BOB,
      expectedVersion: stored.version,
      state: JSON.stringify({ ...before, zone: 1 }),
      order: null,
    });
    expect((await stateOf(repo, BOB)).zone).toBe(1);
    time.now = record.resolveAt + 1000;
    await handleState(deps, ALICE);
    expect(war.attacks()[0]?.summary?.fought).toBe(true);
    const alice = await stateOf(repo, ALICE);
    const [raid] = alice.sorties;
    time.now = Math.max(time.now, raid?.returnsAt ?? 0) + 1000;
    await handleState(deps, ALICE);
    expect((await stateOf(repo, ALICE)).sorties).toHaveLength(0);
  });
});
