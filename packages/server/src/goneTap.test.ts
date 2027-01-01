import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";

const ALICE = "joueur-alice";
const START = 1_000_000;

function game() {
  const deps = {
    repo: createMemoryRepository(),
    clock: () => START + 60_000,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const send = (n: number, order: object) =>
    handleOrder(deps, ALICE, { orderId: `00000000-0000-4000-8000-00000000000${String(n)}`, order });
  return { send, visit: () => handleState(deps, ALICE) };
}

const MITOCHONDRION = { type: "build", organelle: "mitochondrion" };

describe("toucher la cellule ne donne plus rien, vu du serveur (ADR 0284)", () => {
  it("le premier bâtiment marque la partie comme jouée, pour ne jamais l'écraser", async () => {
    const { send } = game();
    const painted = await send(1, { type: "choosePigment", pigment: "madder" });
    expect(painted).toMatchObject({ state: { counters: { harvests: 0 } } });
    expect(await send(2, MITOCHONDRION)).toMatchObject({ state: { counters: { harvests: 1 } } });
  });

  it("un site resté ouvert touche encore : accepté, sans rien donner ni casser", async () => {
    const { send, visit } = game();
    const born = await visit();
    const touched = await send(1, { type: "harvest", taps: 100 });
    expect(touched).toMatchObject({ status: "done", outcome: { ok: true } });
    if (touched.status !== "done" || born.status !== "done") throw new Error("état attendu");
    expect(touched.state.resources).toEqual(born.state.resources);
    const claimed = await send(2, { type: "claimTutorial", tutorial: "Harvest" });
    expect(claimed).toMatchObject({ status: "done", outcome: { ok: false, error: "locked" } });
    expect(await send(3, MITOCHONDRION)).toMatchObject({ outcome: { ok: true } });
  });
});
