import { createPlayer, serializeState } from "@o27/core";
import { MUTATION_IDS, MUTATION_SHARE, UNLOCKS } from "@o27/data";
import type { MutationId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { chosenMutation, sharesOf } from "./mutationShare";
import { JSON_HEADERS, NOW, ORDER_ID, setup, START } from "./router-setup";

/** La part des espèces par mutation (QV-18) : compter les choix, montrer les parts. */
const [FIRST, SECOND, THIRD] = MUTATION_IDS;
/** Le palier où les mutations s'ouvrent, lu dans la table de déblocage. */
const MUTATION_TIER = UNLOCKS.find((unlock) => unlock.orders.includes("chooseMutation"))?.tier ?? 0;
/** La partie gardée en base, une mutation proposée : la base la rend lue, comme `enregistrer` l'a reçue. */
const offered = (mutations: readonly MutationId[] = []): unknown =>
  JSON.parse(
    serializeState({
      ...createPlayer(42, START, NOW),
      tier: MUTATION_TIER,
      mutationOffer: [FIRST, SECOND, THIRD],
      mutations: [...mutations],
    }),
  );

const choose = { orderId: ORDER_ID, order: { type: "chooseMutation", mutation: FIRST } };

describe("compter une mutation choisie", () => {
  it("un choix accepté : noté après la réponse, la première de la saison entre au total", async () => {
    const t = setup();
    t.states.set("joueur-1", { etat: offered(), version: 1 });
    const reply = await t.post("ordre", choose);
    expect(t.logs).toEqual([]);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toEqual([
      { p_saison: 1, p_mutation: FIRST, p_premiere: true },
    ]);
  });

  it("une deuxième mutation : comptée, sans entrer de nouveau au total", async () => {
    const t = setup();
    t.states.set("joueur-1", { etat: offered([THIRD]), version: 1 });
    await t.post("ordre", choose);
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toEqual([
      { p_saison: 1, p_mutation: FIRST, p_premiere: false },
    ]);
  });

  it("rien pour un refus, ni pour un ordre rejoué, ni pour un autre ordre", async () => {
    const t = setup();
    t.states.set("joueur-1", { etat: offered(), version: 1 });
    await t.post("ordre", choose);
    await t.post("ordre", choose);
    await t.post("ordre", { orderId: "00000000-0000-4000-8000-000000000002", order: choose.order });
    await t.post("ordre", {
      orderId: "00000000-0000-4000-8000-000000000003",
      order: { type: "harvest", taps: 1 },
    });
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toHaveLength(1);
    expect(chosenMutation({ status: "busy" })).toBeNull();
  });
});

describe("les parts", () => {
  const counts = (total: number) => ({ "": total, [FIRST]: Math.round(total * 0.38), [SECOND]: 1 });

  it("sous le seuil : aucune part, personne n'est reconnaissable", () => {
    expect(sharesOf({})).toEqual({ shares: {} });
    expect(sharesOf(counts(MUTATION_SHARE.minPlayers - 1))).toEqual({ shares: {} });
  });

  it("au seuil : chaque mutation en pour cent, celles qu'on n'a pas choisies à 0", () => {
    const read = sharesOf(counts(100));
    expect(read?.shares[FIRST]).toBe(38);
    expect(read?.shares[SECOND]).toBe(1);
    expect(read?.shares[THIRD]).toBe(0);
    expect(Object.keys(read?.shares ?? {})).toHaveLength(MUTATION_IDS.length);
  });

  it("une réponse qui n'a pas la forme attendue : illisible", () => {
    expect(sharesOf(null)).toBeNull();
    expect(sharesOf({ "": "vingt" })).toBeNull();
    expect(sharesOf({ "": 30, [FIRST]: -1 })).toBeNull();
  });
});

describe("/mutations", () => {
  it("200 et les parts de la saison en cours", async () => {
    const t = setup();
    t.db.answer("lire_parts_mutations", () => ({ "": 40, [FIRST]: 10 }));
    const reply = await t.post("mutations");
    expect(reply.status).toBe(200);
    expect(reply.headers).toEqual(JSON_HEADERS);
    expect(reply.body).toMatchObject({ shares: { [FIRST]: 25, [SECOND]: 0 } });
    expect(t.db.argsOf("lire_parts_mutations")).toEqual([{ p_saison: 1 }]);
    t.db.answer("lire_parts_mutations", () => null);
    expect((await t.post("mutations")).body).toEqual({ shares: {} });
  });

  it("une erreur ou une réponse illisible de la base : 500 et le journal", async () => {
    const t = setup();
    t.db.fail("lire_parts_mutations", { message: "parts" });
    expect((await t.post("mutations")).status).toBe(500);
    t.db.answer("lire_parts_mutations", () => ({ "": "beaucoup" }));
    expect((await t.post("mutations")).status).toBe(500);
    expect(t.logs).toHaveLength(2);
  });

  it("hors saison : 403, rien lu", async () => {
    const t = setup();
    t.noSeason();
    expect((await t.post("mutations")).status).toBe(403);
    expect(t.db.argsOf("lire_parts_mutations")).toEqual([]);
  });
});
