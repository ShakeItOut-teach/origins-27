import { DAY_MS } from "@o27/core";
import { SEASON_CLOSING, VISITORS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, NOW, setup } from "./router-setup";

describe("la purge des visiteurs qui n'ont jamais joué", () => {
  it("après une visite, ceux de plus de trente jours partent par lots, une fois par période", async () => {
    const t = setup();
    t.db.fail("purger_nouvelles_ami", { message: "nouvelles" });
    await t.post("etat", { info: INFO });
    await t.settle();
    t.time.now += SEASON_CLOSING.purgeEveryMinutes * 60_000 - 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_visiteurs")).toEqual([
      {
        p_cree_avant: new Date(NOW - 30 * DAY_MS).toISOString(),
        p_limite: VISITORS.purgeBatch,
      },
    ]);
    t.time.now += 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_visiteurs")).toHaveLength(2);
  });

  it("en panne : la visite répond, le journal le dit", async () => {
    const t = setup();
    t.db.fail("purger_visiteurs", { message: "visiteurs" });
    expect((await t.post("etat", { info: INFO })).status).toBe(200);
    await t.settle();
    expect(t.logs).toEqual([{ message: "visiteurs" }]);
  });
});
