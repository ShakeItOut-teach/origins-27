import { MICRO, createPlayer, deserializeState, serializeState } from "@o27/core";
import { BALANCE, GENE_ROWS, MUTATION_IDS, MUTATION_SHARE, UNLOCKS } from "@o27/data";
import type { MutationId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { chosenGenes, sharesOf } from "./mutationShare";
import { JSON_HEADERS, NOW, ORDER_ID, setup, START } from "./router-setup";

/** La part des espèces par gène (QV-18) : compter les choix de la grille, montrer les parts. */
const [FIRST, SECOND, THIRD, FOURTH] = MUTATION_IDS;
/** Le palier où la grille s'ouvre, lu dans la table de déblocage. */
const GENES_TIER = UNLOCKS.find((unlock) => unlock.orders.includes("chooseGenes"))?.tier ?? 0;
/** La partie gardée en base, la grille ouverte : la base la rend lue, comme `enregistrer` l'a reçue. */
const atGrid = (mutations: readonly MutationId[] = [], tier = GENES_TIER): unknown => {
  const base = createPlayer(42, START, NOW);
  return JSON.parse(
    serializeState({
      ...base,
      tier,
      mutations: [...mutations],
      resources: { ...base.resources, sugar: 1_000 * MICRO },
      organelles: { ...base.organelles, vacuole: 20, plasmid: 1 },
    }),
  );
};

const choose = {
  orderId: ORDER_ID,
  order: { type: "chooseGenes", genes: ["thickWall", "swiftCilia"] },
};

describe("l'ordre chooseGenes passe par le serveur (ADR 0112)", () => {
  it("deux gènes acceptés : la partie les garde, la ligne est payée, chacun est compté", async () => {
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: atGrid(), version: 1 });
    const reply = await t.post("ordre", choose);
    expect(t.logs).toEqual([]);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    const saved = t.states.get("10000000-0000-4000-8000-000000000001");
    const state = deserializeState(JSON.stringify(saved?.etat));
    expect(state.mutations).toEqual(["thickWall", "swiftCilia"]);
    expect(state.resources.sugar).toBe((1_000 - BALANCE.geneGrid.price.base) * MICRO);
    await t.settle();
    // Le premier gène de la saison fait entrer le joueur au total, une seule fois.
    expect(t.db.argsOf("noter_mutation")).toEqual([
      { p_saison: 1, p_mutation: "thickWall", p_premiere: true },
      { p_saison: 1, p_mutation: "swiftCilia", p_premiere: false },
    ]);
  });

  it("un seul gène : la moitié du prix, et l'autre se prend plus tard (ADR 0279)", async () => {
    const player = "10000000-0000-4000-8000-000000000001";
    const t = setup();
    t.states.set(player, { etat: atGrid(), version: 1 });
    const one = (n: number, gene: MutationId) => ({
      orderId: `00000000-0000-4000-8000-00000000000${String(n)}`,
      order: { type: "chooseGenes", genes: [gene] },
    });
    const kept = () => deserializeState(JSON.stringify(t.states.get(player)?.etat));
    const half = BALANCE.geneGrid.price.base / 2;
    expect((await t.post("ordre", one(1, "thickWall"))).body).toMatchObject({
      outcome: { ok: true },
    });
    expect(kept().resources.sugar).toBe((1_000 - half) * MICRO);
    expect((await t.post("ordre", one(2, "swiftCilia"))).body).toMatchObject({
      outcome: { ok: true },
    });
    expect(kept().mutations).toEqual(["thickWall", "swiftCilia"]);
    expect(kept().resources.sugar).toBe((1_000 - 2 * half) * MICRO);
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toEqual([
      { p_saison: 1, p_mutation: "thickWall", p_premiere: true },
      { p_saison: 1, p_mutation: "rowOneFirstAlone", p_premiere: false },
      { p_saison: 1, p_mutation: "swiftCilia", p_premiere: false },
      { p_saison: 1, p_mutation: "rowOneSecondAlone", p_premiere: false },
    ]);
  });

  it("un gène hors de la ligne ouverte : refusé, rien n'est compté", async () => {
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: atGrid(), version: 1 });
    const wrong = {
      orderId: ORDER_ID,
      order: { type: "chooseGenes", genes: ["thrift", "thickWall"] },
    };
    const reply = await t.post("ordre", wrong);
    expect(reply.body).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "notInOffer" },
    });
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toEqual([]);
  });

  it("un ordre mal formé (trop de gènes, gène inconnu) : refusé avant le moteur", async () => {
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: atGrid(), version: 1 });
    const many = { orderId: ORDER_ID, order: { type: "chooseGenes", genes: [...MUTATION_IDS] } };
    expect((await t.post("ordre", many)).body).toMatchObject({ status: "invalid" });
    const unknown = { orderId: ORDER_ID, order: { type: "chooseGenes", genes: ["wings"] } };
    expect((await t.post("ordre", unknown)).body).toMatchObject({ status: "invalid" });
  });

  it("l'ancien ordre d'un site resté ouvert : refusé par un code qu'il connaît", async () => {
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: atGrid(), version: 1 });
    const old = { orderId: ORDER_ID, order: { type: "chooseMutation", mutation: FIRST } };
    const reply = await t.post("ordre", old);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: false, error: "noOffer" } });
  });

  it("la deuxième ligne, à son palier : comptée, sans entrer de nouveau au total", async () => {
    const t = setup();
    const done: MutationId[] = ["thickWall", "swiftCilia"];
    t.states.set("10000000-0000-4000-8000-000000000001", {
      etat: atGrid(done, BALANCE.geneGrid.rowTiers[1]),
      version: 1,
    });
    const reply = await t.post("ordre", {
      orderId: ORDER_ID,
      order: { type: "chooseGenes", genes: ["thrift", "harpoon"] },
    });
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toEqual([
      { p_saison: 1, p_mutation: "thrift", p_premiere: false },
      { p_saison: 1, p_mutation: "harpoon", p_premiere: false },
    ]);
  });

  it("la deuxième ligne avant son palier : refusée, rien n'est compté", async () => {
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", {
      etat: atGrid(["thickWall", "swiftCilia"]),
      version: 1,
    });
    const reply = await t.post("ordre", {
      orderId: ORDER_ID,
      order: { type: "chooseGenes", genes: ["thrift", "harpoon"] },
    });
    expect(reply.body).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "locked" },
    });
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toEqual([]);
    expect(chosenGenes({ status: "busy" })).toEqual([]);
  });

  it("rien pour un ordre rejoué, ni pour un autre ordre", async () => {
    const t = setup();
    t.states.set("10000000-0000-4000-8000-000000000001", { etat: atGrid(), version: 1 });
    await t.post("ordre", choose);
    await t.post("ordre", choose);
    await t.post("ordre", {
      orderId: "00000000-0000-4000-8000-000000000003",
      order: { type: "harvest", taps: 1 },
    });
    await t.settle();
    expect(t.db.argsOf("noter_mutation")).toHaveLength(2);
  });
});

describe("les parts", () => {
  const counts = (total: number) => {
    const first = Math.round(total * 0.38);
    return { "": total, [FIRST]: first, [SECOND]: 1, [THIRD]: 2 * total - first - 1 };
  };

  it("sous le seuil : aucune part, personne n'est reconnaissable", () => {
    expect(sharesOf({})).toEqual({ shares: {} });
    expect(sharesOf(counts(MUTATION_SHARE.minPlayers - 1))).toEqual({ shares: {} });
  });

  it("au seuil : chaque mutation en pour cent, celles qu'on n'a pas choisies à 0", () => {
    const read = sharesOf(counts(100));
    expect(read?.shares[FIRST]).toBe(38);
    expect(read?.shares[SECOND]).toBe(1);
    expect(read?.shares[FOURTH]).toBe(0);
    expect(Object.keys(read?.shares ?? {})).toHaveLength(MUTATION_IDS.length / GENE_ROWS);
  });

  it("la part d'un gène se compte sur les joueurs de sa ligne, et une ligne sous le seuil n'en rend aucune", () => {
    const read = sharesOf({
      "": 100,
      fastMetabolism: 90,
      digestivePouch: 50,
      swiftCilia: 40,
      thickWall: 20,
      thrift: 15,
      harpoon: 20,
      quickDivision: 10,
      armorPlates: 5,
      voracity: 1,
      flagellum: 1,
    });
    expect(read?.shares).toEqual({
      fastMetabolism: 90,
      digestivePouch: 50,
      swiftCilia: 40,
      thickWall: 20,
      thrift: 60,
      harpoon: 80,
      quickDivision: 40,
      armorPlates: 20,
    });
  });

  it("un joueur qui n'a pris qu'un gène compte pour un joueur entier dans sa ligne", () => {
    const alone = sharesOf({ "": 100, thickWall: 30, swiftCilia: 70, rowOneFirstAlone: 100 });
    expect(alone?.shares.thickWall).toBe(30);
    expect(alone?.shares.swiftCilia).toBe(70);
    const few = MUTATION_SHARE.minPlayers;
    expect(sharesOf({ "": few, thickWall: few, rowOneFirstAlone: few })?.shares.thickWall).toBe(
      100,
    );
    const mixed = sharesOf({
      "": 200,
      ...{ thrift: 40, harpoon: 40, rowTwoFirstAlone: 40, rowTwoSecondAlone: 20 },
      ...{ voracity: 30, flagellum: 10, rowThreeFirstAlone: 30, rowThreeSecondAlone: 10 },
    });
    expect(mixed?.shares).toMatchObject({ thrift: 80, harpoon: 80, voracity: 100, flagellum: 33 });
  });

  it("une réponse qui n'a pas la forme attendue : illisible", () => {
    expect(sharesOf(null)).toBeNull();
    expect(sharesOf({ "": "vingt" })).toBeNull();
    expect(sharesOf({ "": 30, [FIRST]: -1 })).toBeNull();
    expect(sharesOf({ "": 30, rowOneFirstAlone: -1 })).toBeNull();
  });
});

describe("/mutations", () => {
  it("200 et les parts de la saison en cours", async () => {
    const t = setup();
    t.db.answer("lire_parts_mutations", () => ({ "": 40, [FIRST]: 10, [THIRD]: 40, [FOURTH]: 30 }));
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
