// Le lot 3 (ADR 0104, 0106) passe par le serveur : la rotation du Noyau et la recherche des rangs
// de cellules filles, rejouées par le moteur partagé, et leurs refus qui disent le chemin.
import {
  DAY_MS,
  MICRO,
  createPlayer,
  deserializeState,
  rankResearchOffer,
  rotationRow,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

const beginner = (state: PlayerState): PlayerState => ({
  ...state,
  tier: 1,
  organelles: createPlayer(7, START, START).organelles,
  counters: createPlayer(7, START, START).counters,
});

async function ready(shape: (state: PlayerState) => PlayerState, daysIn = 9) {
  const repo = createMemoryRepository();
  const deps: ServerDeps = {
    repo,
    clock: () => START + daysIn * DAY_MS + 60_000,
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

/** Les organites du rang 2 au niveau 4 (le Réticulum compris) : la recherche peut partir. */
function armed(state: PlayerState): PlayerState {
  const organelles = { ...state.organelles };
  for (const organelle of BALANCE.troopRanks[0]?.organelles ?? []) organelles[organelle] = 4;
  return { ...state, organelles };
}

describe("la recherche des rangs passe par le serveur (lot 3)", () => {
  it("l'ordre n'a pas de paramètre : un champ en plus est refusé par le schéma", async () => {
    const { deps } = await ready(armed);
    const extra = { orderId: id(3), order: { type: "researchRank", rank: 5 } };
    expect(await handleOrder(deps, ALICE, extra)).toEqual({ status: "invalid" });
  });

  it("sans les organites du rang, refusée avec ce qui manque ; rejouée telle quelle", async () => {
    const { deps } = await ready((state) => {
      const organelles = { ...armed(state).organelles, symbiosome: 2 };
      return { ...state, organelles };
    });
    const body = { orderId: id(4), order: { type: "researchRank" } };
    const outcome = {
      ok: false,
      error: "needsOrganelle",
      missing: [{ organelle: "symbiosome", level: 4 }],
    };
    expect(await handleOrder(deps, ALICE, body)).toMatchObject({ status: "done", outcome });
    expect(await handleOrder(deps, ALICE, body)).toMatchObject({ status: "done", replayed: true });
  });

  it("acceptée, payée par le serveur ; la même relancée ne paie pas deux fois ; une autre attend", async () => {
    const { deps, repo } = await ready(armed);
    const before = await repo.load(ALICE);
    if (before === null) throw new Error("partie attendue");
    const stored = deserializeState(before.state);
    const offer = rankResearchOffer(stored);
    const body = { orderId: id(5), order: { type: "researchRank" } };
    const first = await handleOrder(deps, ALICE, body);
    if (first.status !== "done") throw new Error("réponse attendue");
    expect(first.outcome).toMatchObject({ ok: true });
    expect(first.state.rankResearch).toMatchObject({ rank: 2 });
    expect(first.state.resources.proteins).toBe(stored.resources.proteins - offer.cost.proteins);
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", replayed: true });
    if (again.status !== "done") throw new Error("réponse attendue");
    expect(again.state.resources).toEqual(first.state.resources);
    const other = await handleOrder(deps, ALICE, {
      orderId: id(6),
      order: { type: "researchRank" },
    });
    expect(other).toMatchObject({ status: "done", outcome: { ok: false, error: "researching" } });
  });

  it("au jour 1, dès les cellules filles : le Réticulum se bâtit et le niveau 2 se recherche (ADR 0200)", async () => {
    const early = (state: PlayerState): PlayerState => ({ ...state, tier: 4 });
    const bare = await ready(early, 0);
    const build = { orderId: id(7), order: { type: "build", organelle: "reticulum" } };
    const built = await handleOrder(bare.deps, ALICE, build);
    expect(built).toMatchObject({ status: "done", outcome: { ok: true } });
    const { deps } = await ready((state) => early(armed(state)), 0);
    const body = { orderId: id(8), order: { type: "researchRank" } };
    const started = await handleOrder(deps, ALICE, body);
    expect(started).toMatchObject({ status: "done", outcome: { ok: true } });
    if (started.status !== "done") throw new Error("réponse attendue");
    expect(started.state).toMatchObject({ tier: 4, rankResearch: { rank: 2 } });
    const drill = { orderId: id(9), order: { type: "drill", power: "fury" } };
    expect(await handleOrder(deps, ALICE, drill)).toMatchObject({ outcome: { error: "locked" } });
  });

  it("avant les cellules filles, le Réticulum et sa recherche restent fermés", async () => {
    const bare = await ready(beginner, 0);
    const build = { orderId: id(11), order: { type: "build", organelle: "reticulum" } };
    expect(await handleOrder(bare.deps, ALICE, build)).toMatchObject({
      outcome: { error: "locked" },
    });
    const { deps } = await ready(beginner, 0);
    const body = { orderId: id(10), order: { type: "researchRank" } };
    expect(await handleOrder(deps, ALICE, body)).toMatchObject({ outcome: { error: "locked" } });
  });
});
