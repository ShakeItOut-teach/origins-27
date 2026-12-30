// Les adaptateurs vers la base : les mêmes appels SQL qu'avant, et ce qui revient de la base
// vérifié avant d'entrer dans le jeu (règle C-01).
import { DAY_MS, partyOf } from "@o27/core";
import { BALANCE, CHEAT, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DbFailure, journalOf } from "./db";
import { createFakeDb } from "./fake-db";
import { createSupabaseRepositories } from "./repositories";
import { readSeason } from "./season";
import type { RaidRecord } from "./war";

function setup() {
  const db = createFakeDb();
  let forgotten = 0;
  const repos = createSupabaseRepositories(db, 7, "visiteur", () => {
    forgotten += 1;
  });
  return { db, ...repos, forgotten: () => forgotten };
}

const RAID: RaidRecord = {
  attacker: "a",
  attackerSlot: 1,
  attackerName: "A",
  attackerBanner: null,
  defenderSlot: 2,
  defenderName: "B",
  defenderBanner: null,
  party: partyOf({ hunter: 1 }),
  startedAt: 1,
  arrivesAt: 2,
  resolveAt: 3,
  cancelled: false,
};

describe("la file des combats", () => {
  it("écrit les attaques, renforts, espionnages et combats avec les arguments d'avant", async () => {
    const t = setup();
    for (const name of ["noter_attaques", "noter_renfort", "noter_espionnage"]) {
      t.db.answer(name, () => null);
    }
    t.db.answer("place_de", () => "joueur-b");
    t.db.answer("regler_attaque", () => true);
    expect(await t.war.ownerOf(2)).toBe("joueur-b");
    await t.war.syncRaids("a", [RAID]);
    const escort = {
      helper: "h",
      helperName: "H",
      attack: "x",
      slot: 2,
      party: RAID.party,
      arrivesAt: 2,
    };
    await t.war.syncEscort(escort);
    const settled = await t.war.settle({
      attack: "x",
      writes: [{ playerId: "a", expectedVersion: 3, state: '{"n":1}' }],
      summary: null,
      battle: null,
    });
    expect(settled).toBe(true);
    expect(t.db.calls.map((call) => call.args)).toEqual([
      { p_saison: 7, p_place: 2, p_joueur: "visiteur" },
      { p_saison: 7, p_attaquant: "a", p_attaques: [RAID] },
      { p_aidant: "h", p_renfort: escort },
      {
        p_attaque: "x",
        p_ecritures: [{ joueur: "a", version: 3, etat: { n: 1 } }],
        p_resultat: null,
        p_detail: null,
        // « Un seul profite » (R-142c) : la fenêtre et le seuil viennent de data.
        p_fenetre_ms: CHEAT.windowDays * DAY_MS,
        p_pillages: CHEAT.minRaids,
        p_marque_jours: CHEAT.markDays,
      },
    ]);
    t.db.answer("place_de", () => null);
    expect(await t.war.ownerOf(3)).toBeNull();
  });

  it("une attaque trouvée, des attaques dues et des renforts : nombres et textes vérifiés", async () => {
    const t = setup();
    t.db.answer("trouver_attaque", () => ({ slot: "4", resolveAt: "90" }));
    t.db.answer("attaques_dues", () => [
      { id: "x", attacker: "a", defender: "b", resolveAt: "5", friends: false },
    ]);
    t.db.answer("renforts_de", () => ["h"]);
    expect(await t.war.findAttack("x")).toEqual({ slot: 4, resolveAt: 90 });
    // L'attaque se cherche dans le monde de celui qui demande.
    expect(t.db.argsOf("trouver_attaque")).toEqual([{ p_attaque: "x", p_joueur: "visiteur" }]);
    expect(await t.war.dueAttacks(10, "a", 3)).toEqual([
      { id: "x", attacker: "a", defender: "b", resolveAt: 5, friends: false },
    ]);
    expect(await t.war.escortsOf("x")).toEqual(["h"]);
    t.db.answer("trouver_attaque", () => null);
    t.db.answer("attaques_dues", () => null);
    t.db.answer("renforts_de", () => null);
    expect(await t.war.findAttack("x")).toBeNull();
    expect(await t.war.dueAttacks(10, "a", 3)).toEqual([]);
    expect(await t.war.escortsOf("x")).toEqual([]);
  });

  it("« attaqué » : la base dit si une attaque attend le joueur, et rien d’autre ne passe", async () => {
    const t = setup();
    t.db.answer("attaque_en_attente", () => true);
    expect(await t.war.underAttack("b")).toBe(true);
    // Dans la saison de la visite : une attaque d’une autre saison ne retient personne.
    expect(t.db.argsOf("attaque_en_attente")).toEqual([{ p_saison: 7, p_joueur: "b" }]);
    t.db.answer("attaque_en_attente", () => false);
    expect(await t.war.underAttack("b")).toBe(false);
    t.db.answer("attaque_en_attente", () => "true");
    await expect(t.war.underAttack("b")).rejects.toThrow("attaque_en_attente");
  });

  it("les attaques dues disent lesquelles opposent deux amis ; sans ce mot, c'est une panne (B-12)", async () => {
    const t = setup();
    const row = { id: "x", attacker: "a", defender: "b", resolveAt: "5" };
    const said = (friends: unknown) => ({ ...row, friends });
    t.db.answer("attaques_dues", () => [said(true), said(false)]);
    const due = await t.war.dueAttacks(10, "a", 3);
    expect(due.map(({ friends }) => friends)).toEqual([true, false]);
    for (const broken of [row, said(null), said("true")]) {
      t.db.answer("attaques_dues", () => [broken]);
      await expect(t.war.dueAttacks(10, "a", 3)).rejects.toThrow("attaques_dues");
    }
  });

  it("une réponse de la base qui n'a pas la forme attendue est une panne", async () => {
    const t = setup();
    t.db.answer("trouver_attaque", () => [1]);
    await expect(t.war.findAttack("x")).rejects.toThrow("trouver_attaque");
    t.db.answer("attaques_dues", () => ({ id: "x" }));
    await expect(t.war.dueAttacks(1, "a", 3)).rejects.toThrow("attaques_dues");
    t.db.answer("attaques_dues", () => [{ id: "x", attacker: "a" }]);
    await expect(t.war.dueAttacks(1, "a", 3)).rejects.toThrow("attaques_dues");
    t.db.answer("renforts_de", () => [1]);
    await expect(t.war.escortsOf("x")).rejects.toThrow("renforts_de");
  });

  it("une erreur de la base remonte, et le journal écrit l'erreur de la base elle-même", async () => {
    const t = setup();
    const failure = { message: "panne" };
    t.db.fail("noter_espionnage", failure);
    const thrown: unknown = await t.war
      .recordSpy({
        spy: "a",
        spySlot: 1,
        spyName: "A",
        spyBanner: null,
        target: "b",
        targetSlot: 2,
        targetName: "B",
        targetBanner: null,
        success: true,
        at: 1,
      })
      .catch((error: unknown) => error);
    expect(thrown).toBeInstanceOf(DbFailure);
    expect(journalOf(thrown)).toBe(failure);
    expect(journalOf("autre")).toBe("autre");
  });
});

describe("la politique des bannières", () => {
  it("vote, guerre et paix : la foule en mémoire est oubliée après chacun", async () => {
    const t = setup();
    t.db.answer("voter_chef", () => true);
    t.db.answer("declarer_guerre", () => true);
    await t.politics.vote("a", 4);
    await t.politics.declareWar("a", "tox");
    await t.politics.makePeace("a", "tox");
    expect(t.forgotten()).toBe(3);
    expect(t.db.calls.map((call) => call.args)).toEqual([
      { p_saison: 7, p_joueur: "a", p_place: 4 },
      { p_saison: 7, p_joueur: "a", p_ennemie: "tox", p_guerre: true },
      { p_saison: 7, p_joueur: "a", p_ennemie: "tox", p_guerre: false },
    ]);
  });
});

describe("les parties", () => {
  it("un ordre déjà traité : son résultat, s'il a la forme d'un résultat", async () => {
    const t = setup();
    const outcomes: unknown[] = [
      { ok: true, events: [{ type: "harvested" }] },
      { ok: false, error: "un-motif-retire-depuis" },
      // Le refus d'une évolution dormante, écrit avant la fin du tirage de saison (RJ-03).
      { ok: false, error: "dormant" },
    ];
    for (const resultat of outcomes) {
      t.db.table("ordres", () => ({ data: { resultat }, error: null }));
      expect(await t.repo.findOutcome("a", "o")).toEqual(resultat);
    }
    for (const resultat of [{ ok: true, events: [1] }, { ok: false }, { ok: "oui" }, null]) {
      t.db.table("ordres", () => ({ data: { resultat }, error: null }));
      await expect(t.repo.findOutcome("a", "o")).rejects.toThrow("ordres");
    }
    t.db.table("ordres", () => ({ data: null, error: { message: "panne" } }));
    await expect(t.repo.findOutcome("a", "o")).rejects.toBeInstanceOf(DbFailure);
  });

  it("un refus rejoué : ce qui manque est relu bâtiment par bâtiment (ADR 0104, règle C-01)", async () => {
    const t = setup();
    const need = (organelle: unknown, level: unknown) => ({ organelle, level });
    const refused = (missing: unknown) => ({ ok: false, error: "needsOrganelle", missing });
    const fine: unknown[] = [
      refused([need("plasmid", 1)]),
      refused([need("wall", 8), need("lysosome", 7)]),
      refused([]),
      refused(ORGANELLE_IDS.map((id) => need(id, 1))),
    ];
    for (const resultat of fine) {
      t.db.table("ordres", () => ({ data: { resultat }, error: null }));
      expect(await t.repo.findOutcome("a", "o")).toEqual(resultat);
    }
    const broken: unknown[] = [
      refused("plasmid"),
      refused({ plasmid: 1 }),
      refused([null]),
      refused(["plasmid"]),
      refused([need("castle", 1)]),
      refused([need("toString", 1)]),
      refused([need(3, 1)]),
      refused([need("plasmid", 0)]),
      refused([need("plasmid", -2)]),
      refused([need("plasmid", 1.5)]),
      refused([need("plasmid", "2")]),
      refused([need("plasmid", Number.MAX_SAFE_INTEGER + 1)]),
      refused([need("plasmid", null)]),
      // Plus de bâtiments qu'il n'en existe : une liste abîmée ou inventée.
      refused([...ORGANELLE_IDS, "plasmid"].map((id) => need(id, 1))),
    ];
    for (const resultat of broken) {
      t.db.table("ordres", () => ({ data: { resultat }, error: null }));
      await expect(t.repo.findOutcome("a", "o"), JSON.stringify(resultat)).rejects.toThrow(
        "ordres",
      );
    }
  });

  it("une partie lue : son état réécrit en texte, sa version vérifiée", async () => {
    const t = setup();
    t.db.table("etats_joueur", () => ({ data: { etat: { n: 1 }, version: 2 }, error: null }));
    expect(await t.repo.load("a")).toEqual({ state: '{"n":1}', version: 2 });
    t.db.table("etats_joueur", () => ({ data: [], error: null }));
    await expect(t.repo.load("a")).rejects.toThrow("etats_joueur");
  });

  it("plusieurs parties lues d'un coup : une borne, chaque ligne vérifiée", async () => {
    const t = setup();
    const row = (joueur: unknown, n: number) => ({ joueur, etat: { n }, version: n });
    t.db.table("etats_joueur", () => ({ data: [row("b", 2), row("a", 1)], error: null }));
    expect([...(await t.repo.loadMany(["a", "b", "c"]))]).toEqual([
      ["b", { state: '{"n":2}', version: 2 }],
      ["a", { state: '{"n":1}', version: 1 }],
    ]);
    expect(t.db.calls).toEqual([
      {
        kind: "from",
        name: "etats_joueur",
        args: [
          ["select", "joueur, etat, version"],
          ["in", "joueur", ["a", "b", "c"]],
          ["limit", 3],
        ],
      },
    ]);
    for (const data of [null, {}, [row(3, 1)], [{ joueur: "a", etat: {} }]]) {
      t.db.table("etats_joueur", () => ({ data, error: null }));
      await expect(t.repo.loadMany(["a"])).rejects.toThrow("etats_joueur");
    }
    t.db.table("etats_joueur", () => ({ data: null, error: { message: "panne" } }));
    await expect(t.repo.loadMany(["a"])).rejects.toThrow("base");
  });

  it("une place prise dans la goutte : un nombre, pour ce joueur, dans un monde de taille data", async () => {
    const t = setup();
    t.db.answer("prendre_place", () => "12");
    expect(await t.repo.nextSlot()).toBe(12);
    expect(t.db.argsOf("prendre_place")).toEqual([
      { p_saison: 7, p_joueur: "visiteur", p_taille: BALANCE.world.organisms },
    ]);
    for (const answer of [-1, 1.5, "x", null]) {
      t.db.answer("prendre_place", () => answer);
      await expect(t.repo.nextSlot()).rejects.toThrow("prendre_place");
    }
  });
});

describe("la saison", () => {
  it("une ligne lue : ses entiers peuvent arriver en texte ; une ligne incomplète n'est rien", () => {
    const start = "2027-01-01T00:00:00.000Z";
    expect(readSeason({ id: "3", debut: start, graine: 27 })).toEqual({
      id: 3,
      start: Date.parse(start),
      seed: 27,
    });
    expect(readSeason({ id: 3, debut: start, graine: "" })).toBeNull();
    expect(readSeason({ id: true, debut: start, graine: 1 })).toBeNull();
    expect(readSeason({ id: 3, graine: 1 })).toBeNull();
    expect(readSeason({ id: 3, debut: "pas une date", graine: 1 })).toBeNull();
    expect(readSeason("saison")).toBeNull();
  });
});
