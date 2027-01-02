// Le Hall of Fame des saisons passées, donné avec la foule (ADR 0111, 26B) : lu dans la base
// (`lire_palmares`), borné, gardé quelques minutes par instance du serveur ; une panne ne coûte
// jamais la foule ni la visite.
import { HALL_OF_FAME_LINES, HALL_OF_FAME_MEMBERS } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import { createCrowdCache, HALL_OF_FAME_MS } from "./season";

const LINE = {
  seasonStart: 1_798_786_800_000,
  world: 1,
  winner: {
    banner: "aby",
    points: 214,
    apexes: 9,
    members: [
      { name: "Velum", lineage: "tyrannosaur", banner: "aby", points: 61, won: 20, rank: 1 },
    ],
  },
  champion: { name: "Velum", lineage: "tyrannosaur", banner: "aby", points: 61, won: 20, rank: 1 },
};

function setup() {
  const db = createFakeDb();
  const time = { now: 1_800_000_000_000 };
  const logs: unknown[] = [];
  db.answer("monde_de", () => 1);
  db.answer("lire_annonces_heros", () => []);
  db.answer("lire_foule_du_monde", () => ({ cards: [] }));
  db.answer("lire_palmares", () => [LINE]);
  const cache = createCrowdCache(
    db,
    () => time.now,
    (error) => logs.push(error),
  );
  return { db, time, logs, cache };
}

describe("le Hall of Fame donné avec la foule", () => {
  it("arrive avec la foule du joueur, borné par le moteur", async () => {
    const t = setup();
    const crowd = await t.cache.read(1, "joueur-1");
    expect(crowd.hallOfFame).toEqual([LINE]);
    expect(t.db.argsOf("lire_palmares")).toEqual([
      { p_limite: HALL_OF_FAME_LINES, p_membres: HALL_OF_FAME_MEMBERS },
    ]);
    expect(t.logs).toEqual([]);
  });

  it("est lu une fois par période et par instance, pour tous les mondes", async () => {
    const t = setup();
    t.db.answer("monde_de", (args) => (args.p_joueur === "joueur-2" ? 2 : 1));
    await t.cache.read(1, "joueur-1");
    await t.cache.read(1, "joueur-2");
    t.time.now += HALL_OF_FAME_MS - 1;
    await t.cache.read(1, "joueur-1");
    expect(t.db.argsOf("lire_palmares")).toHaveLength(1);
    t.time.now += 1;
    await t.cache.read(1, "joueur-1");
    expect(t.db.argsOf("lire_palmares")).toHaveLength(2);
  });

  it("un nom changé ou un compte supprimé quitte le Hall of Fame en une minute", async () => {
    const t = setup();
    const named = { ...LINE, champion: { ...LINE.champion, name: "Mirtal", species: "Velum" } };
    t.db.answer("lire_palmares", () => [named]);
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([named]);
    t.db.answer("lire_palmares", () => [LINE]);
    t.time.now += 60_000;
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([LINE]);
  });

  it("n'est pas lu pour figer une partie : seulement pour une visite", async () => {
    const t = setup();
    await t.cache.tryWorld(1, 3);
    expect(t.db.argsOf("lire_palmares")).toEqual([]);
  });

  it("une panne va au journal : la foule arrive sans lui, puis avec le dernier connu", async () => {
    const t = setup();
    const failure = { message: "palmares" };
    t.db.fail("lire_palmares", failure);
    const first = await t.cache.read(1, "joueur-1");
    expect(first.hallOfFame).toBeUndefined();
    expect(t.logs).toEqual([failure]);
    // La panne ne fait pas relire la base à chaque visite : on attend la période suivante.
    await t.cache.read(1, "joueur-1");
    expect(t.db.argsOf("lire_palmares")).toHaveLength(1);
    t.db.answer("lire_palmares", () => [LINE]);
    t.time.now += HALL_OF_FAME_MS;
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([LINE]);
    t.db.fail("lire_palmares", failure);
    t.time.now += HALL_OF_FAME_MS;
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([LINE]);
  });

  it("une ligne abîmée est écartée ; une réponse illisible va au journal (C-01)", async () => {
    const t = setup();
    t.db.answer("lire_palmares", () => [{ ...LINE, world: "un" }, LINE]);
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([LINE]);
    const odd = setup();
    odd.db.answer("lire_palmares", () => ({ lignes: [] }));
    expect((await odd.cache.read(1, "joueur-1")).hallOfFame).toBeUndefined();
    expect(odd.logs).toHaveLength(1);
  });

  it("vide, il arrive vide : aucune saison n'a encore fini", async () => {
    const t = setup();
    t.db.answer("lire_palmares", () => []);
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([]);
  });

  it("sans monde lisible, le joueur a quand même le Hall of Fame", async () => {
    const t = setup();
    t.db.fail("monde_de", { message: "monde" });
    expect((await t.cache.read(1, "joueur-1")).hallOfFame).toEqual([LINE]);
  });
});
