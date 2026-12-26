// La sanction que voit le joueur (tâche R-142d ; spécification R-142, partie 7) : jointe à `/etat`
// tant qu'il ne l'a pas vue, rangée par « J'ai compris » (`POST …/sanction`), la sienne seulement.
import { describe, expect, it } from "vitest";
import { INFO, JSON_HEADERS, setup } from "./router-setup";

const NOTICE = { id: 3, sorte: "avertissement" };

describe("/etat porte la sanction pas encore vue", () => {
  it("une sanction à voir : jointe à la réponse, lue pour ce joueur et cette saison", async () => {
    const t = setup();
    t.db.answer("sanction_a_voir", () => NOTICE);
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ status: "done", sanction: NOTICE });
    expect(t.db.argsOf("sanction_a_voir")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_saison: 1 },
    ]);
  });

  it("rien à voir : la réponse n'a pas de champ « sanction »", async () => {
    const t = setup();
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.body).not.toHaveProperty("sanction");
  });

  it("une panne, ou une réponse illisible, ne coûte pas la visite ; elle est journalisée", async () => {
    const failed = setup();
    failed.db.fail("sanction_a_voir", { message: "sanction" });
    const one = await failed.post("etat", { info: INFO });
    expect(one.status).toBe(200);
    expect(one.body).not.toHaveProperty("sanction");
    expect(failed.logs).toEqual([{ message: "sanction" }]);

    const broken = setup();
    broken.db.breakDown("sanction_a_voir", new Error("coupure"));
    expect((await broken.post("etat", { info: INFO })).status).toBe(200);
    expect(broken.logs).toHaveLength(1);

    const odd = setup();
    odd.db.answer("sanction_a_voir", () => ({ ...NOTICE, email: "x@y.z" }));
    const two = await odd.post("etat", { info: INFO });
    expect(two.status).toBe(200);
    expect(JSON.stringify(two.body)).not.toContain("x@y.z");
    expect(odd.logs).toHaveLength(1);
  });

  it("un ordre ne la lit pas : une fois par visite suffit", async () => {
    const t = setup();
    await t.post("ordre", { id: "o-1", order: { type: "collect" } });
    expect(t.db.argsOf("sanction_a_voir")).toEqual([]);
  });
});

describe("/sanction : « J'ai compris »", () => {
  it("range la sanction de ce joueur : 200 { vue: true }", async () => {
    const t = setup();
    t.db.answer("voir_sanction", () => true);
    const reply = await t.post("sanction", { vue: 3 });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { vue: true } });
    expect(t.db.argsOf("voir_sanction")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_sanction: 3 },
    ]);
  });

  it("rejouée, ou la sanction d'un autre : 200 { vue: false }, rien ne change", async () => {
    const t = setup();
    t.db.answer("voir_sanction", () => false);
    const reply = await t.post("sanction", { vue: 3 });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { vue: false } });
  });

  it("un corps qui ne va pas : 400, sans rien demander à la base", async () => {
    for (const body of [
      {},
      { vue: "3" },
      { vue: 0 },
      { vue: 1.5 },
      { vue: 3, autre: 1 },
      [3],
      null,
    ]) {
      const t = setup();
      const reply = await t.post("sanction", body);
      expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
      expect(t.db.argsOf("voir_sanction")).toEqual([]);
    }
  });

  it("une erreur de la base : 500, journalisée", async () => {
    const t = setup();
    t.db.fail("voir_sanction", { message: "vue" });
    expect((await t.post("sanction", { vue: 3 })).status).toBe(500);
    expect(t.logs).toEqual([{ message: "vue" }]);
  });
});
