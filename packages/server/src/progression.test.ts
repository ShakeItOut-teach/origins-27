// Le lot 3 (ADR 0104, 0106) passe par le serveur : la rotation du Noyau, rejouée par le moteur
// partagé, et son refus qui dit le chemin, rejoué tel quel.
import { DAY_MS, MICRO, rotationRow } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

/** Une partie du dixième jour, au palier 9, riche, posée en base telle que `shape` la veut. */
async function ready(shape: (state: PlayerState) => PlayerState) {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => START + 9 * DAY_MS + 60_000,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const start = await handleState(deps, ALICE);
  if (start.status !== "done") throw new Error("état attendu");
  const stored = await repo.load(ALICE);
  if (stored === null) throw new Error("partie attendue");
  const state = shape({
    ...start.state,
    tier: 9,
    counters: { ...start.state.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    resources: { sugar: 500_000 * MICRO, bricks: 500_000 * MICRO, proteins: 50_000 * MICRO },
  });
  await repo.commit({
    playerId: ALICE,
    expectedVersion: stored.version,
    state: JSON.stringify(state),
    order: null,
  });
  return { deps, repo };
}

/** Le Noyau au rang 8, et les organites au rang 7 : il manque le rang 8 à toute la ligne 9. */
function behind(state: PlayerState): PlayerState {
  const organelles = { ...state.organelles, nucleus: 8 };
  for (const organelle of rotationRow(9)) organelles[organelle] = 7;
  return { ...state, organelles };
}

describe("la rotation du Noyau passe par le serveur (lot 3)", () => {
  it("monter le Noyau sans sa ligne est refusé avec ce qui manque, et le refus se rejoue tel quel", async () => {
    const { deps } = await ready(behind);
    const body = { orderId: id(1), order: { type: "upgrade", organelle: "nucleus" } };
    const refused = await handleOrder(deps, ALICE, body);
    const outcome = {
      ok: false,
      error: "needsOrganelle",
      missing: rotationRow(9).map((organelle) => ({ organelle, level: 8 })),
    };
    expect(refused).toMatchObject({ status: "done", outcome });
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", outcome, replayed: true });
  });

  it("la ligne au bon rang, le serveur lance le chantier du Noyau", async () => {
    const { deps } = await ready((state) => {
      const late = behind(state);
      const organelles = { ...late.organelles };
      for (const organelle of rotationRow(9)) organelles[organelle] = 8;
      return { ...late, organelles };
    });
    const reply = await handleOrder(deps, ALICE, {
      orderId: id(2),
      order: { type: "upgrade", organelle: "nucleus" },
    });
    expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
    if (reply.status !== "done") throw new Error("réponse attendue");
    expect(reply.state.construction).toMatchObject({ organelle: "nucleus", toLevel: 9 });
  });
});
