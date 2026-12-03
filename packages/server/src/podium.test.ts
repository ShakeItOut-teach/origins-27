// Le classement de la saison et le podium (R-139, tâche A4) : après la fermeture, chaque requête
// fait avancer la clôture d'un pas ; le moteur compte, la base garde et trie. Une panne ne fait
// jamais échouer la requête du joueur.
import { advance, createPlayer, DAY_MS, PODIUM_KINDS, seasonResult, worldTally } from "@o27/core";
import type { SeasonResult } from "@o27/core";
import { BALANCE, SEASON_CLOSING, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import { countFirst, isSeasonResult, readPodium } from "./podium";
import type { PodiumDeps } from "./podium";

const START = Date.UTC(2027, 0, 1, 7);
const END = START + SEASON_DAYS * DAY_MS;

function resultOf(slot: number): SeasonResult {
  const born = createPlayer(slot, START, START, { worldSeed: 27, slot });
  return seasonResult(advance(born, START + DAY_MS).state);
}

function setup(now = END + 60_000) {
  const db = createFakeDb();
  const logs: unknown[] = [];
  const deps: PodiumDeps = {
    db,
    clock: () => now,
    seasonId: 9,
    seasonStart: START,
    log: (error) => logs.push(error),
  };
  for (const name of ["ecrire_monde_compte", "avancer_podium"]) db.answer(name, () => false);
  db.answer("numeroter_rangs", () => 0);
  return { db, logs, deps };
}

const SORTES = PODIUM_KINDS.map(({ kind, count }) => ({ sorte: kind, nombre: count }));
const ADVANCE = {
  p_saison: 9,
  p_pas: SEASON_CLOSING.advanceWorlds,
  p_sortes: SORTES,
  p_joueurs: SEASON_CLOSING.podiumPlayers,
};

describe("le résultat d'une partie figée, relu de la base", () => {
  it("celui que le moteur a calculé est reconnu", () => {
    expect(isSeasonResult(JSON.parse(JSON.stringify(resultOf(3))))).toBe(true);
  });

  it("un résultat abîmé ne l'est pas (C-01)", () => {
    const good = resultOf(3);
    const broken: unknown[] = [
      null,
      { ...good, lineage: "licorne" },
      { ...good, banner: "pirates" },
      { ...good, scores: { ...good.scores, power: "beaucoup" } },
      { ...good, mutations: ["inventee"] },
      { ...good, families: [{ family: "magie", genes: 2 }] },
      { ...good, slot: -1 },
    ];
    for (const value of broken) expect(isSeasonResult(value)).toBe(false);
  });
});

describe("un pas de la clôture", () => {
  it("avant la fermeture, et 30 jours après, rien n'est demandé à la base (B-13)", async () => {
    for (const now of [END - 1, END + SEASON_CLOSING.keepDays * DAY_MS]) {
      const t = setup(now);
      await countFirst(t.deps, "joueur-1");
      expect(t.db.calls).toEqual([]);
    }
  });

  it("un monde prêt est compté par le moteur et écrit en un appel", async () => {
    const t = setup();
    const rows = [
      { joueur: "b", cle: "1200", resultat: resultOf(2) },
      { joueur: "a", cle: "0900", resultat: resultOf(1) },
    ];
    t.db.answer("monde_a_compter", () => ({ etat: "compter", monde: 2, lignes: rows }));
    await countFirst(t.deps, "joueur-1");
    expect(t.db.argsOf("monde_a_compter")).toEqual([
      {
        p_saison: 9,
        p_joueur: "joueur-1",
        p_taille_monde: BALANCE.world.organisms,
        p_essais: SEASON_CLOSING.attempts,
      },
    ]);
    const tally = worldTally(
      rows.map((row) => ({ player: row.joueur, world: 2, key: row.cle, result: row.resultat })),
    );
    expect(t.db.argsOf("ecrire_monde_compte")).toEqual([
      {
        ...ADVANCE,
        p_monde: 2,
        p_rangs: [
          { joueur: "b", rang: 1 },
          { joueur: "a", rang: 2 },
        ],
        p_lignes: tally.lines.map((line) => ({
          sorte: line.kind,
          cle: line.key,
          entree: line.entry,
        })),
        p_lignees: [],
        p_essais: SEASON_CLOSING.attempts,
      },
    ]);
    expect(t.logs).toEqual([]);
  });

  it("le podium écrit ne porte aucun identifiant de joueur (C-09)", async () => {
    const t = setup();
    t.db.answer("monde_a_compter", () => ({
      etat: "compter",
      monde: 1,
      lignes: [{ joueur: "joueur-secret", cle: "1200", resultat: resultOf(2) }],
    }));
    await countFirst(t.deps, "joueur-1");
    const [written] = t.db.argsOf("ecrire_monde_compte") as { p_lignes: unknown }[];
    expect(JSON.stringify(written?.p_lignes)).not.toContain("joueur-secret");
  });

  it("une partie illisible reste hors du décompte, au journal ; les autres sont comptées", async () => {
    const t = setup();
    t.db.answer("monde_a_compter", () => ({
      etat: "compter",
      monde: 1,
      lignes: [
        { joueur: "a", cle: "1200", resultat: resultOf(1) },
        { joueur: "b", cle: "12x0", resultat: resultOf(2) },
        { joueur: "c", cle: "0900", resultat: { name: "?" } },
      ],
    }));
    await countFirst(t.deps, "joueur-1");
    const [written] = t.db.argsOf("ecrire_monde_compte") as { p_rangs: unknown }[];
    expect(written?.p_rangs).toEqual([{ joueur: "a", rang: 1 }]);
    expect(t.logs).toHaveLength(2);
  });

  it("le podium avance, ou un lot de rangs de la saison est numéroté", async () => {
    const forward = setup();
    forward.db.answer("monde_a_compter", () => ({ etat: "avancer" }));
    await countFirst(forward.deps, "joueur-1");
    expect(forward.db.argsOf("avancer_podium")).toEqual([ADVANCE]);

    const ranks = setup();
    ranks.db.answer("monde_a_compter", () => ({ etat: "numeroter" }));
    await countFirst(ranks.deps, "joueur-1");
    expect(ranks.db.argsOf("numeroter_rangs")).toEqual([
      { p_saison: 9, p_lot: SEASON_CLOSING.rankBatch },
    ]);
  });

  it("rien à faire, ou tout est fini : un seul appel", async () => {
    for (const answer of [null, { etat: "fini" }]) {
      const t = setup();
      t.db.answer("monde_a_compter", () => answer);
      await countFirst(t.deps, "joueur-1");
      expect(t.db.calls.map((call) => call.name)).toEqual(["monde_a_compter"]);
      expect(t.logs).toEqual([]);
    }
  });

  it("une panne ou une réponse illisible va au journal et ne lance rien", async () => {
    const failed = setup();
    failed.db.fail("monde_a_compter", { message: "panne" });
    await countFirst(failed.deps, "joueur-1");
    expect(failed.logs).toHaveLength(1);

    for (const answer of [{ etat: "danser" }, { etat: "compter", monde: 0, lignes: [] }, 3]) {
      const t = setup();
      t.db.answer("monde_a_compter", () => answer);
      await countFirst(t.deps, "joueur-1");
      expect(t.logs).toHaveLength(1);
      expect(t.db.argsOf("ecrire_monde_compte")).toEqual([]);
    }

    const write = setup();
    write.db.answer("monde_a_compter", () => ({ etat: "avancer" }));
    write.db.breakDown("avancer_podium", new Error("coupure"));
    await countFirst(write.deps, "joueur-1");
    expect(write.logs).toHaveLength(1);
  });
});

describe("le podium lu par le joueur", () => {
  it("le podium et la ligne du joueur, tels que la base les donne", async () => {
    const t = setup();
    const podium = { joueurs: [], lignes: [], lignees: [] };
    const player = { monde: 1, rangMonde: 4, rangSaison: null, resultat: resultOf(1) };
    t.db.answer("lire_podium", () => ({ podium, joueur: player }));
    const reply = await readPodium(t.deps, "joueur-1");
    expect(t.db.argsOf("lire_podium")).toEqual([{ p_saison: 9, p_joueur: "joueur-1" }]);
    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body ?? "null")).toEqual({
      status: "done",
      podium,
      player: JSON.parse(JSON.stringify(player)) as unknown,
    });
  });

  it("tant qu'il se compte : nul", async () => {
    const t = setup();
    t.db.answer("lire_podium", () => ({ podium: null, joueur: null }));
    expect(JSON.parse((await readPodium(t.deps, "joueur-1")).body ?? "null")).toEqual({
      status: "done",
      podium: null,
      player: null,
    });
  });

  it("une panne ou une réponse illisible répond 500, au journal", async () => {
    const failed = setup();
    failed.db.fail("lire_podium", { message: "panne" });
    expect((await readPodium(failed.deps, "joueur-1")).status).toBe(500);
    const odd = setup();
    odd.db.answer("lire_podium", () => "podium");
    expect((await readPodium(odd.deps, "joueur-1")).status).toBe(500);
    expect([...failed.logs, ...odd.logs]).toHaveLength(2);
  });
});
