import { SEASON_CLOSING } from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, JSON_HEADERS, ORDER_ID, setup } from "./router-setup";

const PLAYER = "10000000-0000-4000-8000-000000000001";
const COUNTED = { premier: "2027-01-03", dernier: "2027-01-03", comptes: 2 };

describe("compter le rythme de jeu, après une visite (ADR 0257)", () => {
  it("un lot part une fois par période, même si les purges d'avant sont en panne", async () => {
    const t = setup();
    t.db.fail("purger_visiteurs", { message: "visiteurs" });
    await t.post("etat", { info: INFO });
    await t.settle();
    t.time.now += SEASON_CLOSING.purgeEveryMinutes * 60_000 - 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("compter_rythmes")).toEqual([{ p_limite: 250, p_garder_jours: 30 }]);
    t.time.now += 1;
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("compter_rythmes")).toHaveLength(2);
  });

  it("en panne : la visite répond la même chose, le journal le dit", async () => {
    const [well, ill] = [setup(), setup()];
    ill.db.fail("compter_rythmes", { message: "rythmes" });
    const [expected, found] = [
      await well.post("etat", { info: INFO }),
      await ill.post("etat", { info: INFO }),
    ];
    await ill.settle();
    expect(found).toEqual(expected);
    expect(ill.logs).toEqual([{ message: "rythmes" }]);
  });

  it("un ordre ne compte rien : son chemin n'a aucun appel de plus", async () => {
    const t = setup();
    const order = { orderId: ORDER_ID, order: { type: "harvest", taps: 1 } };
    expect((await t.post("ordre", order)).status).toBe(200);
    await t.settle();
    expect(t.names()).not.toContain("compter_rythmes");
  });
});

describe("/stats { rythmes: true }, le rythme des joueurs pour un gardien", () => {
  it("un gardien : les tranches comptées par la base, et rien d'autre n'est lu", async () => {
    const t = setup();
    t.db.answer("statistiques_rythmes", () => COUNTED);
    const reply = await t.post("stats", { rythmes: true });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { rythmes: COUNTED } });
    expect(t.names()).toEqual(["prendre_jeton", "getUser", "statistiques_rythmes"]);
    expect(t.db.argsOf("statistiques_rythmes")).toEqual([
      {
        p_joueur: PLAYER,
        p_jours: 7,
        p_pauses: [7200, 14_400, 21_600, 28_800],
        p_parts: [25, 50, 75],
        p_heures: [6, 12, 18],
        p_minimum: 10,
      },
    ]);
  });

  it("un compte ordinaire : 403, sans aucun chiffre", async () => {
    const t = setup();
    t.db.answer("statistiques_rythmes", () => null);
    const reply = await t.post("stats", { rythmes: true });
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
  });

  it("la base en panne : 500 au même format, et le journal le dit", async () => {
    const t = setup();
    t.db.fail("statistiques_rythmes", { message: "rythmes" });
    const reply = await t.post("stats", { rythmes: true });
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toEqual([{ message: "rythmes" }]);
  });

  it.each([[{ rythmes: true, joueur: PLAYER }], [{ rythmes: "oui" }], [{}], [null]])(
    "un autre corps, %j, rend les statistiques d'avant",
    async (body) => {
      const t = setup();
      t.db.answer("statistiques", () => null);
      expect((await t.post("stats", body)).status).toBe(403);
      expect(t.names()).toEqual(["prendre_jeton", "getUser", "statistiques"]);
    },
  );
});
