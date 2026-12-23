// Sur la terre ferme, les événements rapportent deux fois plus (ADR 0115, décision 5) : le
// serveur le tient, ordre par ordre. Deux joueurs du même monde, l'un APEX, l'autre encore sous
// la mer, récoltent le même gisement d'éruption et affrontent le même Léviathan.
import {
  DAY_MS,
  MICRO,
  ZONE_COUNT,
  eventDeposits,
  gatherOffer,
  oceanEvents,
  othersTaken,
  partyOf,
  firstSortie,
} from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { ZoneEventKind } from "@o27/data";
import { describe, expect, it } from "vitest";
import { describeTake } from "./community";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const BOB = "joueur-bob";
const START = 1_000_000;
const HOUR = 3_600_000;
const LAND = BALANCE.events.land.gainPercent;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

/** Le premier événement de cette sorte en cours à partir du jour 10, et l'heure où le prendre. */
function firstEvent(kind: ZoneEventKind): { event: ZoneEvent; at: number } {
  for (let at = START + 9 * DAY_MS; at < START + 26 * DAY_MS; at += HOUR) {
    const event = oceanEvents(27, at).find((entry) => entry.kind === kind);
    if (event !== undefined) return { event, at: event.startsAt + HOUR };
  }
  throw new Error(`aucun événement : ${kind}`);
}

/** Alice a pris pied sur la terre ferme, Bob non ; tout le reste est pareil. */
async function world(at: number) {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => at,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  for (const player of [ALICE, BOB]) {
    const start = await handleState(deps, player);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(player);
    if (stored === null) throw new Error("partie attendue");
    const state: PlayerState = {
      ...start.state,
      tier: BALANCE.apex.tier,
      zone: ZONE_COUNT - 1,
      energy: 50,
      troops: partyOf({ toxic: 400 }),
      resources: { sugar: 10 * MICRO, bricks: 10 * MICRO, proteins: 10 * MICRO },
      apex: player === ALICE ? { endsAt: START, place: 2 } : null,
    };
    await repo.commit({
      playerId: player,
      expectedVersion: stored.version,
      state: JSON.stringify(state),
      order: null,
    });
  }
  return deps;
}

describe("la terre ferme passe par le serveur (ADR 0115, décision 5)", () => {
  it("éruption : l'APEX rapporte le double du même gisement, qui n'en perd pas plus", async () => {
    const { event, at } = firstEvent("eruption");
    const [deposit] = eventDeposits(event);
    if (deposit === undefined) throw new Error("gisement attendu");
    const deps = await world(at);
    const order = { type: "gather", deposit: deposit.id };
    const land = await handleOrder(deps, ALICE, { orderId: id(1), order });
    const sea = await handleOrder(deps, BOB, { orderId: id(2), order });
    if (land.status !== "done" || sea.status !== "done") throw new Error("réponse attendue");
    expect(land.outcome).toMatchObject({ ok: true });
    expect(sea.outcome).toMatchObject({ ok: true });
    const seaLoot = firstSortie(sea.state, "expedition")?.loot ?? 0;
    expect(seaLoot).toBeGreaterThan(0);
    expect(firstSortie(land.state, "expedition")?.loot).toBe(Math.floor((seaLoot * LAND) / 100));
    expect(land.state.taken[deposit.id]).toBe(sea.state.taken[deposit.id]);
    // Rejoué, l'ordre ne récolte pas une seconde fois.
    const again = await handleOrder(deps, ALICE, { orderId: id(1), order });
    expect(again).toMatchObject({ status: "done", replayed: true });
    if (again.status !== "done") throw new Error("réponse attendue");
    expect(again.state.taken).toEqual(land.state.taken);
  });

  it("éruption : la base note ce que la récolte retire, pas ce que l'APEX rapporte (B-06)", async () => {
    const { event, at } = firstEvent("eruption");
    const [deposit] = eventDeposits(event);
    if (deposit === undefined) throw new Error("gisement attendu");
    const deps = await world(at);
    const order = { type: "gather", deposit: deposit.id };
    const landBody = { orderId: id(6), order };
    const seaBody = { orderId: id(7), order };
    const land = await handleOrder(deps, ALICE, landBody);
    const sea = await handleOrder(deps, BOB, seaBody);
    const landTake = describeTake(ALICE, landBody, land);
    const seaTake = describeTake(BOB, seaBody, sea);
    if (landTake === null || seaTake === null) throw new Error("prises attendues");
    if (land.status !== "done") throw new Error("réponse attendue");
    // Le gisement perd autant, que la récolte soit faite sur la terre ferme ou sous la mer.
    expect(landTake.amount).toBe(seaTake.amount);
    expect(landTake.amount).toBe(land.state.taken[deposit.id]);
    expect(landTake.amount).toBeLessThan(firstSortie(land.state, "expedition")?.loot ?? 0);
    // La foule relue : chacun voit la prise de l'autre dans le gisement, et rien de plus.
    const taken = { [deposit.id]: landTake.amount + seaTake.amount };
    const crowded = { ...deps, crowd: () => Promise.resolve({ cards: [], taken }) };
    const alice = await handleState(crowded, ALICE);
    const bob = await handleState(crowded, BOB);
    if (alice.status !== "done" || bob.status !== "done") throw new Error("état attendu");
    expect(othersTaken(alice.state, deposit.id)).toBe(seaTake.amount);
    expect(othersTaken(bob.state, deposit.id)).toBe(landTake.amount);
    // Sa récolte suivante n'est pas plafonnée par une prise fantôme : les deux joueurs voient
    // le même reste dans le gisement.
    const next = gatherOffer(alice.state, deposit, at);
    expect(next.drawn).toBe(gatherOffer(bob.state, deposit, at).drawn);
  });

  it("grand prédateur : l'APEX part pour deux fois plus de protéines, au même prix", async () => {
    const { event, at } = firstEvent("leviathan");
    const deps = await world(at);
    const order = { type: "huntLeviathan", event: event.id, party: partyOf({ toxic: 400 }) };
    const land = await handleOrder(deps, ALICE, { orderId: id(3), order });
    const sea = await handleOrder(deps, BOB, { orderId: id(4), order });
    if (land.status !== "done" || sea.status !== "done") throw new Error("réponse attendue");
    expect(land.outcome).toMatchObject({ ok: true });
    expect(sea.outcome).toMatchObject({ ok: true });
    const seaProteins = firstSortie(sea.state, "hunt")?.proteins ?? 0;
    expect(seaProteins).toBeGreaterThan(0);
    expect(firstSortie(land.state, "hunt")?.proteins).toBe(Math.floor((seaProteins * LAND) / 100));
    // Le prix ne change pas : la même énergie, payée une fois.
    expect(firstSortie(land.state, "hunt")?.energy).toBe(BALANCE.events.leviathan.energy);
    expect(firstSortie(sea.state, "hunt")?.energy).toBe(BALANCE.events.leviathan.energy);
  });

  it("un gisement d'événement inconnu reste refusé, APEX ou non", async () => {
    const { at } = firstEvent("eruption");
    const deps = await world(at);
    const order = { type: "gather", deposit: "v:0:0:1:0" };
    const refused = await handleOrder(deps, ALICE, { orderId: id(5), order });
    expect(refused).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "unknownPlace" },
    });
  });
});
