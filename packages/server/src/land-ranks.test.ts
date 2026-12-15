// Sur la terre ferme, chaque organite gagne un rang de plus, où la réserve double (ADR 0115,
// décision 6) : le serveur le tient, ordre par ordre. Deux joueurs du même monde, tout au rang
// 20, l'un APEX, l'autre encore sous la mer, demandent le même rang de plus.
import { DAY_MS, MICRO, ZONE_COUNT, capacity } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import type { MemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const BOB = "joueur-bob";
const START = 1_000_000;
const NOW = START + 25 * DAY_MS;
const SEA_TOP = BALANCE.higherRanks.maxLevel;
const LAND_TOP = SEA_TOP + BALANCE.apex.landRanks.levels;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function deps(repo: MemoryRepository, at: number): ServerDeps {
  return { repo, clock: () => at, newSeed: () => 42, seasonStart: START, worldSeed: 27 };
}

/** Alice a pris pied sur la terre ferme, Bob non ; tout le reste est pareil. */
async function world(): Promise<MemoryRepository> {
  const repo = createMemoryRepository();
  const top = Object.fromEntries(ORGANELLE_IDS.map((organelle) => [organelle, SEA_TOP]));
  for (const player of [ALICE, BOB]) {
    const start = await handleState(deps(repo, NOW), player);
    if (start.status !== "done") throw new Error("état attendu");
    const stored = await repo.load(player);
    if (stored === null) throw new Error("partie attendue");
    const state: PlayerState = {
      ...start.state,
      tier: BALANCE.apex.tier,
      zone: ZONE_COUNT - 1,
      organelles: top as Record<OrganelleId, number>,
      resources: { sugar: 10 ** 15, bricks: 10 ** 15, proteins: 10 * MICRO },
      apex: player === ALICE ? { endsAt: NOW - DAY_MS, place: 2 } : null,
    };
    await repo.commit({
      playerId: player,
      expectedVersion: stored.version,
      state: JSON.stringify(state),
      order: null,
    });
  }
  return repo;
}

describe("le rang de la terre ferme passe par le serveur (ADR 0115, décision 6)", () => {
  it("la Vacuole 21 : acceptée pour l'APEX, refusée sous la mer, et un ordre rejoué ne change rien", async () => {
    const repo = await world();
    const order = { type: "upgrade", organelle: "vacuole" };
    const land = await handleOrder(deps(repo, NOW), ALICE, { orderId: id(1), order });
    const sea = await handleOrder(deps(repo, NOW), BOB, { orderId: id(2), order });
    if (land.status !== "done" || sea.status !== "done") throw new Error("réponse attendue");
    expect(land.outcome).toMatchObject({ ok: true });
    expect(land.state.construction).toMatchObject({ organelle: "vacuole", toLevel: LAND_TOP });
    expect(sea.outcome).toEqual({ ok: false, error: "needsLand" });
    expect(sea.state.construction).toBeNull();
    // Rejoué, l'ordre ne paie pas une seconde fois et ne met rien de plus en file.
    const again = await handleOrder(deps(repo, NOW), ALICE, { orderId: id(1), order });
    expect(again).toMatchObject({ status: "done", replayed: true });
    if (again.status !== "done") throw new Error("réponse attendue");
    expect(again.state.resources).toEqual(land.state.resources);
    expect(again.state.buildQueue).toEqual(land.state.buildQueue);
    // Un refus rejoué reste le même refus.
    const refusedAgain = await handleOrder(deps(repo, NOW), BOB, { orderId: id(2), order });
    expect(refusedAgain).toMatchObject({
      status: "done",
      replayed: true,
      outcome: { ok: false, error: "needsLand" },
    });
  });

  it("le chantier fini, la réserve de l'APEX a doublé", async () => {
    const repo = await world();
    const order = { type: "upgrade", organelle: "vacuole" };
    const sent = await handleOrder(deps(repo, NOW), ALICE, { orderId: id(3), order });
    if (sent.status !== "done") throw new Error("réponse attendue");
    const before = capacity(sent.state, "sugar");
    const endsAt = sent.state.construction?.endsAt ?? NOW;
    const later = await handleState(deps(repo, endsAt + 1000), ALICE);
    if (later.status !== "done") throw new Error("état attendu");
    expect(later.state.organelles.vacuole).toBe(LAND_TOP);
    expect(capacity(later.state, "sugar")).toBe(2 * before);
  });

  it("le Noyau 21 aussi, puis plus rien au-delà", async () => {
    const repo = await world();
    const order = { type: "upgrade", organelle: "nucleus" };
    const first = await handleOrder(deps(repo, NOW), ALICE, { orderId: id(4), order });
    expect(first).toMatchObject({ status: "done", outcome: { ok: true } });
    const second = await handleOrder(deps(repo, NOW), ALICE, { orderId: id(5), order });
    expect(second).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "maxLevel" },
    });
  });
});
