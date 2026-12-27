import { DAY_MS, createPlayer, partyOf, readCrowd, serializeState, speciesOf } from "@o27/core";
import { nameForm } from "@o27/core/player-name";
import { GESTURE_KEEP_DAYS, GESTURE_MAX, PLAYER_NAME, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import { JSON_HEADERS, NOW, START, INFO, setup } from "./router-setup";
import { handleOrder } from "./service";
import { ALICE, BOB, CAROL, id, world } from "./war.fixture";

const PLAYER = "10000000-0000-4000-8000-000000000001";
const FRIENDS_TIER = elementTier("friends");
const SECRET = "courriel@exemple.test";
const WEEK = PLAYER_NAME.changeDays * DAY_MS;

function player(tier = FRIENDS_TIER) {
  const t = setup();
  const state = { ...createPlayer(7, START, NOW, { worldSeed: 27, slot: 0 }), tier };
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  return t;
}

function choosing(reply: object, tier = FRIENDS_TIER) {
  const t = player(tier);
  const row = { neuf: false, premier: false, nom: null, choisi_le: null, joueur: SECRET };
  t.db.answer("choisir_nom", () => ({ ...row, ...reply }));
  return t;
}

const done = (body: object) => ({
  status: 200,
  headers: JSON_HEADERS,
  body: { status: "done", ...body },
});
const FAILED = { status: 500, headers: JSON_HEADERS, body: { error: "server" } };
const noted = (gesture: string) => ({
  p_jour: new Date(NOW).toISOString().slice(0, 10),
  p_palier: FRIENDS_TIER,
  p_gestes: { [gesture]: 1 },
  p_plafond: GESTURE_MAX,
  p_garder_jours: GESTURE_KEEP_DAYS,
});

describe("/nom { choisir }", () => {
  it("range le nom, donne sa forme à la base avec les délais de data, et dit le prochain changement", async () => {
    const t = choosing({
      reponse: "fait",
      neuf: true,
      premier: true,
      nom: "Mirtal",
      choisi_le: NOW,
    });
    expect(await t.post("nom", { choisir: "  M1rtal " })).toEqual(
      done({ chosen: "done", name: "Mirtal", nextAt: NOW + WEEK }),
    );
    expect(t.db.argsOf("choisir_nom")).toEqual([
      {
        p_saison: 1,
        p_joueur: PLAYER,
        p_nom: "M1rtal",
        p_forme: nameForm("Mirtal"),
        p_jours_changement: PLAYER_NAME.changeDays,
        p_jours_garde: PLAYER_NAME.keepDays,
        p_precedents: PLAYER_NAME.formerShown,
      },
    ]);
    expect(t.db.argsOf("noter_gestes")).toEqual([noted("nameFirst")]);
  });

  it("un changement se compte à part, et le même nom redemandé ne compte pas", async () => {
    const fait = { reponse: "fait", nom: "Corail", choisi_le: NOW };
    const changed = choosing({ ...fait, neuf: true });
    await changed.post("nom", { choisir: "Corail" });
    expect(changed.db.argsOf("noter_gestes")).toEqual([noted("nameChanged")]);
    const again = choosing(fait);
    expect((await again.post("nom", { choisir: "Corail" })).body).toMatchObject({ chosen: "done" });
    expect(again.db.argsOf("noter_gestes")).toEqual([]);
  });

  it.each([
    ["pris", "taken", "nameTaken"],
    ["trop_tot", "tooSoon", "nameTooSoon"],
    ["sanction", "sanctioned", "nameSanctioned"],
  ])("la base refuse, %s : le nom porté reste, avec sa date", async (reponse, chosen, gesture) => {
    const t = choosing({ reponse, nom: "Corail", choisi_le: NOW - DAY_MS });
    expect(await t.post("nom", { choisir: "Mirtal" })).toEqual(
      done({ chosen, name: "Corail", nextAt: NOW - DAY_MS + WEEK }),
    );
    expect(t.db.argsOf("noter_gestes")).toEqual([noted(gesture)]);
  });

  it.each([
    ["Al", "short", "nameShape"],
    ["a".repeat(17), "long", "nameShape"],
    ["Mir_tal", "characters", "nameShape"],
    ["1234", "letters", "nameShape"],
    ["Gardien", "reserved", "nameReserved"],
    ["Photomonas", "latin", "nameLatin"],
    ["Spécimen 12", "latin", "nameLatin"],
    ["Specimen", "latin", "nameLatin"],
    ["Spec1men 3", "latin", "nameLatin"],
    ["xxconnardxx", "insult", "nameInsult"],
  ])("%s est refusé avant la base : %s", async (name, chosen, gesture) => {
    const t = choosing({ reponse: "fait" });
    t.db.answer("lire_nom", () => ({ nom: "Corail", choisi_le: NOW - WEEK }));
    expect(await t.post("nom", { choisir: name })).toEqual(
      done({ chosen, name: "Corail", nextAt: null }),
    );
    expect(t.db.argsOf("choisir_nom")).toEqual([]);
    expect(t.db.argsOf("noter_gestes")).toEqual([noted(gesture)]);
  });

  it("avant le palier des amis, rien n'est choisi ni compté", async () => {
    const t = choosing({ reponse: "fait", neuf: true }, FRIENDS_TIER - 1);
    expect(await t.post("nom", { choisir: "Mirtal" })).toEqual(
      done({ chosen: "locked", name: null, nextAt: null }),
    );
    expect(t.names()).not.toContain("choisir_nom");
    expect(t.names()).not.toContain("noter_gestes");
    const unborn = setup();
    expect((await unborn.post("nom", { choisir: "Mirtal" })).body).toMatchObject({
      chosen: "locked",
    });
  });

  it("la foule gardée en mémoire est relue après un nom neuf, pas après un refus", async () => {
    const reads = async (reply: object) => {
      const t = choosing(reply);
      t.db.answer("monde_de", () => 1);
      await t.post("etat", { info: INFO });
      await t.post("nom", { choisir: "Mirtal" });
      await t.post("etat", { info: INFO });
      return t.db.argsOf("lire_foule_du_monde").length;
    };
    const kept = await reads({ reponse: "pris" });
    const renamed = { reponse: "fait", neuf: true, nom: "Mirtal", choisi_le: NOW };
    expect(await reads(renamed)).toBe(kept + 1);
  });

  it.each([
    [null],
    [{ choisir: 3 }],
    [{ choisir: "Mirtal", joueur: PLAYER }],
    [{ nom: "Mirtal" }],
    [{ choisir: "a".repeat(101) }],
  ])("une demande abîmée est refusée sans toucher à la base : %j", async (body) => {
    const t = choosing({ reponse: "fait" });
    expect(await t.post("nom", body)).toEqual({
      status: 400,
      headers: JSON_HEADERS,
      body: { status: "invalid" },
    });
    expect(t.names()).not.toContain("choisir_nom");
  });

  it.each([
    [null],
    [{ reponse: "peut-être", neuf: true, premier: true }],
    [{ reponse: "fait", neuf: "oui", premier: true, nom: "Mirtal", choisi_le: NOW }],
    [{ reponse: "fait", neuf: true, premier: true, nom: 3, choisi_le: NOW }],
    [{ reponse: "fait", neuf: true, premier: true, nom: "Mirtal", choisi_le: "hier" }],
  ])(
    "une réponse illisible de la base va au journal, sans rien dire au joueur : %j",
    async (row) => {
      const t = player();
      t.db.answer("choisir_nom", () => row);
      expect(await t.post("nom", { choisir: "Mirtal" })).toEqual(FAILED);
      expect(t.logs).toHaveLength(1);
      expect(JSON.stringify(t.logs)).not.toContain("Mirtal");
    },
  );
});

describe("/nom {}", () => {
  it("lit le nom porté et le prochain changement, à tout palier", async () => {
    const t = player(1);
    t.db.answer("lire_nom", () => ({ nom: "Mirtal", choisi_le: NOW - DAY_MS, joueur: SECRET }));
    expect(await t.post("nom", {})).toEqual(done({ name: "Mirtal", nextAt: NOW - DAY_MS + WEEK }));
    expect(t.db.argsOf("lire_nom")).toEqual([{ p_joueur: PLAYER }]);
  });

  it("sans nom choisi, ni nom ni date", async () => {
    expect(await player().post("nom", {})).toEqual(done({ name: null, nextAt: null }));
  });

  it("une panne répond 500", async () => {
    const t = player();
    t.db.fail("lire_nom", { message: "panne" });
    expect(await t.post("nom", {})).toEqual(FAILED);
  });
});

describe("les noms abandonnés", () => {
  it("se libèrent après une visite, avant l'effacement des visiteurs, avec les délais de data", async () => {
    const t = setup();
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.db.argsOf("purger_noms")).toEqual([
      {
        p_jours_visiteur: PLAYER_NAME.visitorDays,
        p_jours_precedents: PLAYER_NAME.formerDays,
        p_limite: PLAYER_NAME.purgeBatch,
      },
    ]);
    const names = t.names();
    expect(names.indexOf("purger_noms")).toBeLessThan(names.indexOf("purger_visiteurs"));
  });

  it("une panne n'arrête pas les autres effacements", async () => {
    const t = setup();
    t.db.fail("purger_noms", { message: "noms" });
    await t.post("etat", { info: INFO });
    await t.settle();
    expect(t.names()).toContain("purger_visiteurs");
    expect(t.logs).toEqual([{ message: "noms" }]);
  });
});

describe("le journal de l'alliance nomme comme les autres voient", () => {
  async function named() {
    const played = await world();
    const seen = played.deps.crowd;
    const crowd = async () => {
      const { cards } = (await seen?.()) ?? { cards: [] };
      return readCrowd({
        cards: cards.map((card) => ({
          ...card,
          name: `Nom ${String(card.slot)}`,
          species: card.name,
        })),
      });
    };
    return { ...played, deps: { ...played.deps, crowd } };
  }

  it("l'attaquant, sa cible, l'espion et l'allié en renfort portent leur nom choisi", async () => {
    const { deps, war, alice0, bob0, carol0 } = await named();
    const rival = `o:${String(bob0.slot)}`;
    const party = partyOf({ hunter: 30 });
    await handleOrder(deps, ALICE, { orderId: id(1), order: { type: "spyRival", rival } });
    await handleOrder(deps, ALICE, { orderId: id(2), order: { type: "sendRaid", rival, party } });
    const attack = war.attacks()[0];
    const attackerName = `Nom ${String(alice0.slot)}`;
    const defenderName = `Nom ${String(bob0.slot)}`;
    expect(attack?.record).toMatchObject({ attackerName, defenderName });
    expect(war.spies()).toMatchObject([
      { spyName: attackerName, targetName: defenderName, target: BOB },
    ]);
    const escorts: unknown[] = [];
    const watched = {
      ...war,
      syncEscort: (record: unknown) => {
        escorts.push(record);
        return Promise.resolve();
      },
    };
    await handleOrder({ ...deps, war: watched }, CAROL, {
      orderId: id(3),
      order: { type: "reinforceAlly", attack: attack?.id ?? "", slot: bob0.slot, party },
    });
    expect(escorts).toMatchObject([{ helperName: `Nom ${String(carol0.slot)}` }]);
  });

  it("sans nom choisi, leur espèce, comme avant", async () => {
    const { deps, war, alice0, bob0 } = await world();
    const rival = `o:${String(bob0.slot)}`;
    await handleOrder(deps, ALICE, { orderId: id(1), order: { type: "spyRival", rival } });
    expect(war.spies()).toMatchObject([{ spyName: speciesOf(alice0).name }]);
  });
});
