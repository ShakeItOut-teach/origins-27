import { ORDER_RECEIPTS, SEASON_CLOSING } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, ORDER_ID, setup } from "./router-setup";

const { purgeBatch, purgePasses } = ORDER_RECEIPTS;
const LOT = { p_limite: 20_000, p_garder_jours: 7 };

async function visited(answer: (pass: number) => unknown) {
  const t = setup();
  let pass = 0;
  t.db.answer("purger_ordres", () => answer((pass += 1)));
  expect((await t.post("etat", { info: INFO })).status).toBe(200);
  await t.settle();
  return { t, lots: t.db.argsOf("purger_ordres") };
}

describe("effacer le détail des actions, après une visite (ADR 0267)", () => {
  it("un seul lot quand il n'en reste plus, après le compte du rythme", async () => {
    const { t, lots } = await visited(() => purgeBatch - 1);
    expect(lots).toEqual([LOT]);
    const names = t.names();
    expect(names.indexOf("compter_rythmes")).toBeLessThan(names.indexOf("purger_ordres"));
  });

  it("un arriéré : un lot de plus tant que le dernier était plein, jamais sans fin", async () => {
    expect((await visited((pass) => (pass < 3 ? purgeBatch : 0))).lots).toHaveLength(3);
    expect((await visited(() => purgeBatch)).lots).toHaveLength(purgePasses);
  });

  it("une fois par période, comme les autres purges", async () => {
    const { t } = await visited(() => 0);
    t.time.now += SEASON_CLOSING.purgeEveryMinutes * 60_000 - 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_ordres")).toHaveLength(1);
    t.time.now += 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_ordres")).toHaveLength(2);
  });

  it("en panne : la visite répond, le journal le dit une fois, aucun autre lot ne part", async () => {
    const t = setup();
    t.db.fail("purger_ordres", { message: "ordres" });
    t.db.fail("compter_rythmes", { message: "rythmes" });
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([{ message: "rythmes" }, { message: "ordres" }]);
    expect(t.db.argsOf("purger_ordres")).toHaveLength(1);
  });

  it("un appel qui lève va au journal", async () => {
    const { t } = await visited(() => {
      throw new Error("coupé");
    });
    expect(t.logs).toHaveLength(1);
  });

  it("un ordre n'efface rien : son chemin n'a aucun appel de plus", async () => {
    const t = setup();
    const order = { orderId: ORDER_ID, order: { type: "harvest", taps: 1 } };
    expect((await t.post("ordre", order)).status).toBe(200);
    await t.settle();
    expect(t.names()).not.toContain("purger_ordres");
  });
});
