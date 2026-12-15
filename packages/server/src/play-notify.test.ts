// Le calcul des instants à prévenir (QV-20, ADR 0110) fait avancer la partie. S'il échouait,
// la visite et l'ordre, déjà écrits, répondent quand même ; l'erreur va au journal (règle B-07).
import { describe, expect, it, vi } from "vitest";
import type * as Notify from "./notify";
import { INFO, ORDER_ID, setup } from "./router-setup";

vi.mock("./notify", async (original) => ({
  ...(await original<typeof Notify>()),
  plannedNotifications: () => {
    throw new Error("calcul en panne");
  },
}));

describe("le calcul des notifications en panne", () => {
  it("un ordre écrit répond 200, sans prévoir de notification ; l'erreur est journalisée", async () => {
    const t = setup();
    const reply = await t.post("ordre", {
      orderId: ORDER_ID,
      order: { type: "harvest", taps: 3 },
    });
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.names()).not.toContain("prevoir_notifications");
    expect(t.names()).toContain("noter_ordre");
    expect(t.logs).toEqual([new Error("calcul en panne")]);
  });

  it("une visite répond 200, sans prévoir de notification", async () => {
    const t = setup();
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    await t.settle();
    expect(t.names()).not.toContain("prevoir_notifications");
    expect(t.logs).toEqual([new Error("calcul en panne")]);
  });
});
