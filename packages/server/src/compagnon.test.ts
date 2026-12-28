import { SAVE_VERSION, createPlayer, serializeState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { JSON_HEADERS, NOW, setup, START } from "./router-setup";

const PLAYER = "10000000-0000-4000-8000-000000000001";

const FORMER_ORDERS = [
  { type: "tamePredator", predator: "p:0:0:0", party: { hunter: 1 } },
  { type: "shareGene", family: "predation" },
  { type: "releaseCompanion" },
];

function formerSave(): Record<string, unknown> {
  const born = createPlayer(42, START, NOW, { worldSeed: 27, slot: 4 });
  const saved = JSON.parse(serializeState({ ...born, tier: 9 })) as Record<string, unknown>;
  const genes = { metabolism: 0, predation: 4, mobility: 1, resilience: 0 };
  return { ...saved, version: 34, companion: { species: 2, genes } };
}

describe("un site resté ouvert avant le retrait du compagnon (C-16, ADR 0170)", () => {
  it("ses anciens ordres sont refusés proprement : 400, rien d'écrit, rien de compté", async () => {
    const t = setup();
    const etat = formerSave();
    t.states.set(PLAYER, { etat, version: 1 });
    for (const [index, order] of FORMER_ORDERS.entries()) {
      const orderId = `00000000-0000-4000-8000-00000000010${String(index)}`;
      const reply = await t.post("ordre", { orderId, order });
      expect(reply, order.type).toEqual({
        status: 400,
        headers: JSON_HEADERS,
        body: { status: "invalid" },
      });
    }
    await t.settle();
    expect(t.logs).toEqual([]);
    expect(t.states.get(PLAYER)).toEqual({ etat, version: 1 });
    expect(t.names()).not.toContain("enregistrer");
    expect(t.names()).not.toContain("noter_ordre");
  });

  it("l'état qu'il redemande ensuite arrive, plus récent que lui et sans compagnon", async () => {
    const t = setup();
    t.states.set(PLAYER, { etat: formerSave(), version: 1 });
    const reply = await t.post("etat", {});
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ state: { version: SAVE_VERSION, tier: 9 } });
    expect(JSON.stringify(reply.body)).not.toContain("companion");
  });

  it("son prochain ordre connu passe, et la partie s'écrit dans la version neuve", async () => {
    const t = setup();
    t.states.set(PLAYER, { etat: formerSave(), version: 1 });
    const order = { type: "harvest", taps: 1 };
    const orderId = "00000000-0000-4000-8000-000000000110";
    const reply = await t.post("ordre", { orderId, order });
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    const saved = JSON.stringify(t.states.get(PLAYER)?.etat);
    expect(saved).toContain(`"version":${String(SAVE_VERSION)}`);
    expect(saved).not.toContain("companion");
  });
});
