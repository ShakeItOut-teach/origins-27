// Les trois recherches qui renforcent les héros (propriétaire, 19/12/2026) passent par le serveur :
// le schéma des ordres les connaît, le moteur partagé les exprime, et la force du héros en place
// grandit dans la partie que le serveur garde.
import { DAY_MS, MICRO, heroSlotBonusIn, researchOffer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;
const NOW = START + 9 * DAY_MS + 60_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

/**
 * Une partie du dixième jour, au palier 7, riche, un Plasmide, la Limule en attaque. Elle a
 * dévoré d'autres héros : sa force dépasse 500, assez pour que les 2 % du premier niveau de
 * Férocité (ADR 0145) se voient dans un pourcentage arrondi à l'entier.
 */
async function ready(at: { now: number }) {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => at.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const start = await handleState(deps, ALICE);
  if (start.status !== "done") throw new Error("état attendu");
  const stored = await repo.load(ALICE);
  if (stored === null) throw new Error("partie attendue");
  const state: PlayerState = {
    ...start.state,
    tier: 7,
    counters: { ...start.state.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    organelles: { ...start.state.organelles, nucleus: 3, plasmid: 3 },
    resources: { sugar: 500_000 * MICRO, bricks: 500_000 * MICRO, proteins: 50_000 * MICRO },
    heroes: {
      ...start.state.heroes,
      owned: { "heros-limule": { level: 10, stars: 2, absorbed: 400 } },
      offense: "heros-limule",
    },
  };
  await repo.commit({
    playerId: ALICE,
    expectedVersion: stored.version,
    state: JSON.stringify(state),
    order: null,
  });
  return deps;
}

describe("les recherches des héros passent par le serveur", () => {
  it("la Férocité est acceptée, rejouée sans effet, et renforce le héros offensif à son heure", async () => {
    const at = { now: NOW };
    const deps = await ready(at);
    const before = await handleState(deps, ALICE);
    if (before.status !== "done") throw new Error("état attendu");
    const offer = researchOffer(before.state, "ferocity");
    const body = { orderId: id(1), order: { type: "research", evolution: "ferocity" } };
    const reply = await handleOrder(deps, ALICE, body);
    expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
    if (reply.status !== "done") throw new Error("réponse attendue");
    expect(reply.state.research).toMatchObject({ evolution: "ferocity", toLevel: 1 });
    // Rejouer le même ordre ne paie pas deux fois.
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", replayed: true });
    if (again.status !== "done") throw new Error("réponse attendue");
    expect(again.state.resources).toEqual(reply.state.resources);
    // À l'heure dite, le serveur l'a exprimée : le héros en place est plus fort.
    at.now = NOW + offer.durationMs;
    const after = await handleState(deps, ALICE);
    if (after.status !== "done") throw new Error("état attendu");
    expect(after.state.evolutions.ferocity).toBe(1);
    const weak = heroSlotBonusIn(before.state, "offense");
    const strong = heroSlotBonusIn(after.state, "offense");
    expect(strong?.percent).toBeGreaterThan(weak?.percent ?? Number.POSITIVE_INFINITY);
  });

  it("la Ténacité et le Courant porteur sont acceptés ; une recherche inconnue est refusée par le schéma", async () => {
    for (const [n, evolution] of [
      [2, "rampart"],
      [3, "current"],
    ] as const) {
      const deps = await ready({ now: NOW });
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(n),
        order: { type: "research", evolution },
      });
      expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
    }
    const deps = await ready({ now: NOW });
    const refused = await handleOrder(deps, ALICE, {
      orderId: id(4),
      order: { type: "research", evolution: "notAResearch" },
    });
    expect(refused).toEqual({ status: "invalid" });
  });
});
