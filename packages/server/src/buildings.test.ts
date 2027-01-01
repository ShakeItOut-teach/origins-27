import { SAVE_VERSION, DAY_MS, MICRO } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;

function id(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

/** Une partie du dixième jour, au palier 9, riche, posée en base sans rejouer toute la saison. */
async function ready(built: Partial<Record<OrganelleId, number>> = {}) {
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
  const state = {
    ...start.state,
    tier: 9,
    counters: { ...start.state.counters, harvests: 10, organellesBuilt: 4, mutationsChosen: 1 },
    organelles: { ...start.state.organelles, mitochondrion: 4, vacuole: 5, nucleus: 5, ...built },
    resources: { sugar: 50_000 * MICRO, bricks: 50_000 * MICRO, proteins: 5_000 * MICRO },
  };
  await repo.commit({
    playerId: ALICE,
    expectedVersion: stored.version,
    state: JSON.stringify(state),
    order: null,
  });
  return { deps, repo };
}

describe("les bâtiments de l'ADR 0104 passent par le serveur", () => {
  it("le Plasmide et le Réticulum se construisent par un ordre du serveur, que son schéma accepte", async () => {
    for (const organelle of ["plasmid", "reticulum"] as const) {
      const { deps } = await ready();
      const reply = await handleOrder(deps, ALICE, {
        orderId: id(1),
        order: { type: "build", organelle },
      });
      expect(reply, organelle).toMatchObject({ status: "done", outcome: { ok: true } });
      if (reply.status !== "done") throw new Error("réponse attendue");
      expect(reply.state.construction).toMatchObject({ organelle, toLevel: 1 });
    }
    const { deps } = await ready();
    const unknown = await handleOrder(deps, ALICE, {
      orderId: id(2),
      order: { type: "build", organelle: "embassy" },
    });
    expect(unknown.status).toBe("invalid");
  });

  it("le Symbiosome se bâtit puis s'améliore par un ordre du serveur (ADR 0170, ADR 0279)", async () => {
    const bare = await ready();
    const build = { type: "build", organelle: "symbiosome" };
    const built = await handleOrder(bare.deps, ALICE, { orderId: id(7), order: build });
    expect(built).toMatchObject({ status: "done", outcome: { ok: true } });
    const { deps } = await ready({ symbiosome: 1 });
    const reply = await handleOrder(deps, ALICE, {
      orderId: id(6),
      order: { type: "upgrade", organelle: "symbiosome" },
    });
    expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
    if (reply.status !== "done") throw new Error("réponse attendue");
    expect(reply.state.construction).toMatchObject({ organelle: "symbiosome", toLevel: 2 });
  });

  it("sans son bâtiment, l'ordre est refusé avec ce qui manque, et le refus se rejoue tel quel", async () => {
    const { deps } = await ready();
    const body = { orderId: id(3), order: { type: "buyMutation" } };
    const refused = await handleOrder(deps, ALICE, body);
    const outcome = {
      ok: false,
      error: "needsOrganelle",
      missing: [{ organelle: "plasmid", level: 1 }],
    };
    expect(refused).toMatchObject({ status: "done", outcome });
    const again = await handleOrder(deps, ALICE, body);
    expect(again).toMatchObject({ status: "done", outcome, replayed: true });
    // Les autres refus restent comme avant : sans liste.
    const other = await handleOrder(deps, ALICE, { orderId: id(4), order: { type: "strikeHunt" } });
    if (other.status !== "done") throw new Error("réponse attendue");
    expect(other.outcome).toEqual({ ok: false, error: "noHunt" });
  });

  it("une partie écrite par le serveur se relit à la version courante, bâtiments compris", async () => {
    const { deps, repo } = await ready();
    await handleOrder(deps, ALICE, {
      orderId: id(5),
      order: { type: "build", organelle: "plasmid" },
    });
    const saved = await repo.load(ALICE);
    if (saved === null) throw new Error("partie attendue");
    expect(JSON.parse(saved.state)).toMatchObject({
      version: SAVE_VERSION,
      organelles: { plasmid: 0, reticulum: 0, symbiosome: 0, junctions: 0 },
      construction: { organelle: "plasmid", toLevel: 1 },
    });
  });
});

describe("l'Emballeur, l'Estomac et les Jonctions, retirés, sont refusés par le serveur (ADR 0135, ADR 0201)", () => {
  it("ni bâtis ni améliorés, même par une partie riche qui les a déjà, et rien ne bouge", async () => {
    let n = 10;
    for (const organelle of ["golgi", "lysosome", "junctions"] as const) {
      for (const type of ["build", "upgrade"] as const) {
        const { deps } = await ready({ golgi: 2, lysosome: 2, junctions: 2 });
        n += 1;
        const reply = await handleOrder(deps, ALICE, {
          orderId: id(n),
          order: { type, organelle },
        });
        expect(reply, `${type} ${organelle}`).toMatchObject({
          status: "done",
          outcome: { ok: false, error: "locked" },
        });
        if (reply.status !== "done") throw new Error("réponse attendue");
        expect(reply.state.construction).toBeNull();
        expect(reply.state.organelles[organelle]).toBe(2);
      }
    }
  });
});
