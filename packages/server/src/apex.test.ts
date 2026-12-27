// Le nouvel APEX (ADR 0104, 0106, plan BP-04) passe par le serveur : tous les organites au
// niveau 20, puis la sortie des eaux, sans date. Le refus nomme ce qui manque et se rejoue tel quel.
// Prendre pied sur la terre ferme ne donne plus de coffre (ADR 0115) ; un coffre déjà gagné reste.
import { DAY_MS, MICRO, apexOffer, deserializeState, boostsKept } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;
const TOP = BALANCE.apex.allBuildingsLevel;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

/** Une partie du jour `day`, au palier de l'APEX, dans la zone éclairée, riche, posée en base. */
async function ready(day: number, shape: (state: PlayerState) => PlayerState) {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => START + (day - 1) * DAY_MS + 60_000,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const start = await handleState(deps, ALICE);
  if (start.status !== "done") throw new Error("état attendu");
  const stored = await repo.load(ALICE);
  if (stored === null) throw new Error("partie attendue");
  const organelles = { ...start.state.organelles };
  for (const organelle of ORGANELLE_IDS) organelles[organelle] = TOP;
  const state = shape({
    ...start.state,
    tier: BALANCE.apex.tier,
    zone: 3,
    organelles,
    resources: { sugar: 10 ** 7 * MICRO, bricks: 10 ** 7 * MICRO, proteins: 10 ** 6 * MICRO },
  });
  await repo.commit({
    playerId: ALICE,
    expectedVersion: stored.version,
    state: JSON.stringify(state),
    order: null,
  });
  return { deps, repo };
}

describe("le nouvel APEX passe par le serveur (BP-04)", () => {
  it("un organite sous le niveau 20 : refusé avec ce qui manque, et le refus se rejoue tel quel", async () => {
    const { deps, repo } = await ready(10, (state) => ({
      ...state,
      organelles: { ...state.organelles, receptor: TOP - 2, nucleus: TOP - 1 },
    }));
    const body = { orderId: id(1), order: { type: "leaveWater" } };
    const outcome = {
      ok: false,
      error: "needsOrganelle",
      missing: [
        { organelle: "receptor", level: TOP },
        { organelle: "nucleus", level: TOP },
      ],
    };
    const refused = await handleOrder(deps, ALICE, body);
    expect(refused).toMatchObject({ status: "done", outcome });
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", outcome, replayed: true });
    const kept = await repo.load(ALICE);
    expect(kept === null ? null : deserializeState(kept.state).apex).toBeNull();
  });

  it("tout au niveau 20 : le serveur lance la sortie des eaux, payée une fois, quel que soit le jour", async () => {
    const { deps, repo } = await ready(10, (state) => state);
    const before = await repo.load(ALICE);
    if (before === null) throw new Error("partie attendue");
    const stored = deserializeState(before.state);
    const offer = apexOffer(stored);
    const body = { orderId: id(2), order: { type: "leaveWater" } };
    const sent = await handleOrder(deps, ALICE, body);
    if (sent.status !== "done") throw new Error("réponse attendue");
    expect(sent.outcome).toMatchObject({ ok: true });
    expect(sent.state.apex).toEqual({ endsAt: deps.clock() + offer.durationMs, place: 0 });
    expect(sent.state.resources.sugar).toBe(stored.resources.sugar - offer.cost.sugar);
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", replayed: true });
    if (again.status !== "done") throw new Error("réponse attendue");
    expect(again.state.resources).toEqual(sent.state.resources);
    const other = await handleOrder(deps, ALICE, { orderId: id(3), order: { type: "leaveWater" } });
    expect(other).toMatchObject({ status: "done", outcome: { ok: false, error: "busy" } });
  });

  it("l'ordre n'a pas de paramètre : un champ en plus est refusé par le schéma", async () => {
    const { deps } = await ready(10, (state) => state);
    const extra = { orderId: id(4), order: { type: "leaveWater", place: 1 } };
    expect(await handleOrder(deps, ALICE, extra)).toEqual({ status: "invalid" });
  });

  it("à l'arrivée, le serveur fixe la place sans coffre ni boost (ADR 0115)", async () => {
    const { deps } = await ready(10, (state) => state);
    const sent = await handleOrder(deps, ALICE, { orderId: id(5), order: { type: "leaveWater" } });
    if (sent.status !== "done") throw new Error("réponse attendue");
    const endsAt = sent.state.apex?.endsAt ?? 0;
    const later = await handleState({ ...deps, clock: () => endsAt + 60_000 }, ALICE);
    if (later.status !== "done") throw new Error("état attendu");
    expect(later.state.apex?.place).toBeGreaterThan(0);
    // Un jour passe : la ligue peut en donner un, celui de l'APEX n'existe plus.
    expect(later.state.chests.filter((chest) => chest.kind === "apex")).toEqual([]);
    expect(boostsKept(later.state)).toBe(boostsKept(sent.state));
  });

  it("un coffre de l'APEX gagné avant l'ADR 0115 reste au joueur et s'ouvre une seule fois", async () => {
    const chest = {
      kind: "apex" as const,
      at: START + 9 * DAY_MS,
      level: 3,
      sugar: 12_000 * MICRO,
      bricks: 9_000 * MICRO,
      proteins: 1_800 * MICRO,
      energy: 0,
      boosts: 12,
    };
    const { deps, repo } = await ready(10, (state) => ({
      ...state,
      apex: { endsAt: chest.at, place: 3 },
      chests: [chest],
    }));
    const before = await repo.load(ALICE);
    if (before === null) throw new Error("partie attendue");
    const kept = deserializeState(before.state);
    expect(kept.chests).toEqual([chest]);
    const body = { orderId: id(6), order: { type: "openReward", index: 0 } };
    const opened = await handleOrder(deps, ALICE, body);
    if (opened.status !== "done") throw new Error("réponse attendue");
    expect(opened.outcome).toMatchObject({ ok: true });
    expect(opened.state.chests).toEqual([]);
    expect(boostsKept(opened.state)).toBe(boostsKept(kept) + chest.boosts);
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", replayed: true });
    if (again.status !== "done") throw new Error("réponse attendue");
    expect(boostsKept(again.state)).toBe(boostsKept(opened.state));
  });
});
