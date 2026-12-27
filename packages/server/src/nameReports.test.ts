import { createPlayer, serializeState } from "@o27/core";
import { GESTURE_KEEP_DAYS, GESTURE_MAX, PLAYER_NAME, elementTier } from "@o27/data";
import { NAME_REPORTS } from "@o27/data/name-reports";
import { describe, expect, it } from "vitest";
import { BOB, INFO, JSON_HEADERS, NOW, START, setup } from "./router-setup";

const PLAYER = "10000000-0000-4000-8000-000000000001";
const FRIENDS_TIER = elementTier("friends");
const SPECIES = "Lycozoon abyssalis";
const SEEN = { place: BOB.slot, nom: "Vilain" };
const FAILED = { status: 500, headers: JSON_HEADERS, body: { error: "server" } };
const NOT_GUARDIAN = { status: 403, headers: JSON_HEADERS, body: { error: "gardien" } };
const INVALID = { status: 400, headers: JSON_HEADERS, body: { status: "invalid" } };

function player(tier = FRIENDS_TIER) {
  const t = setup();
  const state = { ...createPlayer(7, START, NOW, { worldSeed: 27, slot: 0 }), tier };
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  return t;
}

function reporting(reply: unknown, tier = FRIENDS_TIER) {
  const t = player(tier);
  t.db.answer("signaler_nom", () => reply);
  return t;
}

const done = (body: object) => ({ status: 200, headers: JSON_HEADERS, body });
const noted = (gesture: string, tier: number) => ({
  p_jour: new Date(NOW).toISOString().slice(0, 10),
  p_palier: tier,
  p_gestes: { [gesture]: 1 },
  p_plafond: GESTURE_MAX,
  p_garder_jours: GESTURE_KEEP_DAYS,
});

describe("/nom { signaler }", () => {
  it("donne à la base la place, le nom vu et les limites, et rend l'espèce seule", async () => {
    const t = reporting({ reponse: "fait", neuf: true, espece: SPECIES, porteur: "secret" });
    expect(await t.post("nom", { signaler: SEEN })).toEqual(
      done({ status: "done", reported: "done", species: SPECIES }),
    );
    expect(t.db.argsOf("signaler_nom")).toEqual([
      {
        p_saison: 1,
        p_joueur: PLAYER,
        p_place: BOB.slot,
        p_nom: "Vilain",
        p_max: NAME_REPORTS.perWindow,
        p_heures: NAME_REPORTS.windowHours,
        p_jours: NAME_REPORTS.keepDays,
      },
    ]);
    expect(t.db.argsOf("noter_gestes")).toEqual([noted("nameReported", FRIENDS_TIER)]);
  });

  it("rejoué, il répond pareil et ne se compte pas", async () => {
    const t = reporting({ reponse: "fait", neuf: false, espece: SPECIES });
    expect((await t.post("nom", { signaler: SEEN })).body).toMatchObject({ reported: "done" });
    expect(t.db.argsOf("noter_gestes")).toEqual([]);
  });

  it.each([
    ["parti", "gone"],
    ["trop", "limit"],
  ])("la base refuse, %s : dit, sans rien compter", async (reponse, reported) => {
    const t = reporting({ reponse, neuf: false, espece: null });
    expect(await t.post("nom", { signaler: SEEN })).toEqual(
      done({ status: "done", reported, species: null }),
    );
    expect(t.db.argsOf("noter_gestes")).toEqual([]);
  });

  it("avant le palier des amis, rien ne part à la base", async () => {
    const t = reporting({ reponse: "fait", neuf: true, espece: SPECIES }, FRIENDS_TIER - 1);
    expect(await t.post("nom", { signaler: SEEN })).toEqual(
      done({ status: "done", reported: "locked", species: null }),
    );
    expect(t.names()).not.toContain("signaler_nom");
  });

  it.each([
    [{ signaler: { place: BOB.slot } }],
    [{ signaler: { ...SEEN, joueur: PLAYER } }],
    [{ signaler: SEEN, choisir: "Mirtal" }],
  ])("une demande abîmée est refusée sans toucher à la base : %j", async (body) => {
    const t = reporting({ reponse: "fait" });
    expect(await t.post("nom", body)).toEqual(INVALID);
    expect(t.names()).not.toContain("signaler_nom");
  });

  it.each([
    [null],
    [{ reponse: "peut-être", neuf: true, espece: SPECIES }],
    [{ reponse: "fait", neuf: "oui", espece: SPECIES }],
    [{ reponse: "fait", neuf: true, espece: null }],
  ])("une réponse illisible de la base va au journal : %j", async (reply) => {
    const t = reporting(reply);
    expect(await t.post("nom", { signaler: SEEN })).toEqual(FAILED);
    expect(t.logs).toHaveLength(1);
    expect(JSON.stringify(t.logs)).not.toContain("Vilain");
  });
});

describe("/nom, un nom retiré", () => {
  it("se dit à son porteur tant qu'il n'en a pas choisi un autre", async () => {
    const t = player();
    t.db.answer("lire_nom", () => ({ nom: null, choisi_le: null, retire: true }));
    expect((await t.post("nom", {})).body).toEqual({
      status: "done",
      name: null,
      nextAt: null,
      withdrawn: true,
    });
  });

  it("ne se reprend pas : refusé d'un mot que les anciens sites connaissent, compté à part", async () => {
    const t = player();
    const kept = { nom: null, choisi_le: null, retire: true };
    t.db.answer("choisir_nom", () => ({ reponse: "retire", neuf: false, premier: false, ...kept }));
    expect((await t.post("nom", { choisir: "Vilain" })).body).toEqual({
      status: "done",
      chosen: "insult",
      name: null,
      nextAt: null,
      withdrawn: true,
    });
    expect(t.db.argsOf("noter_gestes")).toEqual([noted("nameWithdrawnAsked", FRIENDS_TIER)]);
  });
});

describe("/etat, les noms que le joueur a signalés", () => {
  const visit = async (answer: () => unknown, tier = FRIENDS_TIER) => {
    const t = player(tier);
    t.db.answer("noms_caches", answer);
    const reply = await t.post("etat", { info: INFO });
    return { t, reply };
  };

  it("viennent à chaque visite, à tout palier, nom et espèce seulement", async () => {
    for (const tier of [1, FRIENDS_TIER]) {
      const { t, reply } = await visit(
        () => [{ name: "Vilain", species: SPECIES, porteur: "secret" }],
        tier,
      );
      expect(reply.body).toMatchObject({ reportedNames: [{ name: "Vilain", species: SPECIES }] });
      expect(JSON.stringify(reply.body)).not.toContain("secret");
      expect(t.db.argsOf("noms_caches")).toEqual([
        { p_joueur: PLAYER, p_limite: NAME_REPORTS.hiddenMax },
      ]);
    }
  });

  it("aucun : rien de plus dans la réponse", async () => {
    expect((await visit(() => [])).reply.body).not.toHaveProperty("reportedNames");
  });

  it("une panne ou une ligne abîmée ne coûte pas la visite, et se distingue de « aucun »", async () => {
    for (const wrong of [null, [{ name: "Vilain" }], [{ name: "", species: SPECIES }]]) {
      const { t, reply } = await visit(() => wrong);
      expect(reply.status).toBe(200);
      expect(reply.body).toMatchObject({ reportedNames: null });
      expect(t.logs).toHaveLength(1);
    }
  });
});

const ROW = {
  id: 7,
  name: "Vilain",
  species: SPECIES,
  now: "Vilain",
  former: ["Velum"],
  reports: 3,
  since: NOW,
  own: false,
};

function guarding(answers: Readonly<Record<string, unknown>>, names: unknown = [ROW]) {
  const t = setup();
  t.db.answer("lire_noms_signales", () => names);
  for (const [name, reply] of Object.entries(answers)) t.db.answer(name, () => reply);
  return t;
}

describe("/noms, pour un gardien", () => {
  it("lit les noms à regarder, sans dire qui porte ni qui signale", async () => {
    const t = guarding({}, [{ ...ROW, porteur: "secret" }]);
    expect(await t.post("noms", {})).toEqual(done({ names: [ROW] }));
    expect(t.db.argsOf("lire_noms_signales")).toEqual([
      { p_joueur: PLAYER, p_limite: NAME_REPORTS.shown, p_precedents: PLAYER_NAME.formerShown },
    ]);
    expect(await guarding({}, []).post("noms")).toEqual(done({ names: [] }));
  });

  it("un compte ordinaire ne lit ni ne décide : 403", async () => {
    const t = guarding({ garder_nom: null, retirer_nom: null }, null);
    for (const body of [{}, { garder: 7 }, { retirer: 7 }])
      expect(await t.post("noms", body)).toEqual(NOT_GUARDIAN);
    expect(t.db.argsOf("lire_noms_signales")).toHaveLength(1);
    expect(t.db.argsOf("noter_gestes")).toEqual([]);
  });

  it("garder, retirer : la décision part, se compte, et la liste revient à jour", async () => {
    const t = guarding({ garder_nom: "fait", retirer_nom: "fait" }, []);
    expect(await t.post("noms", { garder: 7 })).toEqual(done({ names: [], decided: "done" }));
    expect(await t.post("noms", { retirer: 8 })).toEqual(done({ names: [], decided: "done" }));
    expect(t.db.argsOf("garder_nom")).toEqual([{ p_joueur: PLAYER, p_signalement: 7 }]);
    expect(t.db.argsOf("retirer_nom")).toEqual([
      { p_joueur: PLAYER, p_signalement: 8, p_jours: NAME_REPORTS.keepDays },
    ]);
    expect(t.db.argsOf("noter_gestes")).toEqual([noted("nameKept", 0), noted("nameWithdrawn", 0)]);
  });

  it.each([
    ["parti", "gone"],
    ["sien", "own"],
    ["deja_garde", "kept"],
    ["deja_retire", "withdrawn"],
  ])("déjà réglé, %s : dit, sans rien compter", async (reply, decided) => {
    const t = guarding({ retirer_nom: reply });
    expect((await t.post("noms", { retirer: 7 })).body).toEqual({ names: [ROW], decided });
    expect(t.db.argsOf("noter_gestes")).toEqual([]);
  });

  it("la foule gardée en mémoire est relue après un retrait, pas après « garder »", async () => {
    const reads = async (body: object) => {
      const t = player();
      t.db.answer("monde_de", () => 1);
      for (const name of ["garder_nom", "retirer_nom"]) t.db.answer(name, () => "fait");
      t.db.answer("lire_noms_signales", () => []);
      await t.post("etat", { info: INFO });
      await t.post("noms", body);
      await t.post("etat", { info: INFO });
      return t.db.argsOf("lire_foule_du_monde").length;
    };
    expect(await reads({ retirer: 7 })).toBe((await reads({ garder: 7 })) + 1);
  });

  it("entre deux saisons, le gardien décide encore", async () => {
    const t = guarding({ retirer_nom: "fait" }, []);
    t.noSeason();
    expect((await t.post("noms", { retirer: 7 })).status).toBe(200);
  });

  it.each([[{ garder: 0 }], [{ retirer: "7" }], [{ garder: 7, retirer: 7 }], [[7]], ["7"]])(
    "une demande abîmée est refusée sans toucher à la base : %j",
    async (body) => {
      const t = guarding({});
      expect(await t.post("noms", body)).toEqual(INVALID);
      expect(t.names()).toEqual(["prendre_jeton", "getUser"]);
    },
  );

  it("une panne ou une réponse illisible : 500, au journal, jamais « rien à regarder »", async () => {
    const read = guarding({}, [{ ...ROW, reports: 0 }]);
    expect(await read.post("noms", {})).toEqual(FAILED);
    const word = guarding({ garder_nom: "peut-être" });
    expect(await word.post("noms", { garder: 7 })).toEqual(FAILED);
    const down = guarding({});
    down.db.fail("retirer_nom", { message: "panne" });
    expect(await down.post("noms", { retirer: 7 })).toEqual(FAILED);
    expect(down.names()).not.toContain("lire_noms_signales");
    expect([...read.logs, ...word.logs, ...down.logs]).toHaveLength(3);
  });
});

describe("l'effacement des signalements", () => {
  it("passe après une visite, avec la durée de data ; sa panne n'arrête pas les autres", async () => {
    const t = setup();
    t.db.fail("purger_signalements_nom", { message: "signalements" });
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_signalements_nom")).toEqual([
      { p_jours: NAME_REPORTS.keepDays, p_limite: NAME_REPORTS.purgeBatch },
    ]);
    expect(t.names()).toContain("purger_visiteurs");
    expect(t.logs).toEqual([{ message: "signalements" }]);
  });
});
