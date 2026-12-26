import { DAY_MS, createPlayer, serializeState } from "@o27/core";
import {
  CHEAT,
  FRIENDS,
  FRIEND_RAIDED_GESTURE,
  GESTURE_KEEP_DAYS,
  GESTURE_MAX,
  elementTier,
} from "@o27/data";
import { describe, expect, it } from "vitest";
import { INFO, JSON_HEADERS, NOW, START, setup } from "./router-setup";

const FRIENDS_TIER = elementTier("friends");
const PLAYER = "10000000-0000-4000-8000-000000000001";
const NOTICE = { id: 3, sorte: "avertissement_pille" };
const SECRET = "courriel@exemple.test";

function visitor(tier = FRIENDS_TIER) {
  const t = setup();
  const state = { ...createPlayer(7, START, NOW, { worldSeed: 27, slot: 0 }), tier };
  t.states.set(PLAYER, { etat: JSON.parse(serializeState(state)) as unknown, version: 1 });
  return t;
}

function warned(found: unknown) {
  const t = visitor();
  t.db.answer("avertissements_ami", () => found);
  return t;
}

describe("/etat prévient les deux amis avant le troisième pillage", () => {
  it("demande avec l'heure du serveur, et la fenêtre et le seuil mêmes de la détection", async () => {
    const t = warned(null);
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.body).not.toHaveProperty("friendRaids");
    expect(t.db.argsOf("avertissements_ami")).toEqual([
      {
        p_joueur: PLAYER,
        p_saison: 1,
        p_maintenant: NOW,
        p_fenetre_ms: CHEAT.windowDays * DAY_MS,
        p_pillages: CHEAT.minRaids,
        p_amis: FRIENDS.maxFriends,
      },
    ]);
  });

  it("à qui pille, les places ; à qui est pillé, son ami : numéro, nom et place, rien d'autre", async () => {
    const t = warned({
      pilleur: [12, 44],
      pille: [
        { numero: 4, nom: "Vorticella", place: 7, joueur: SECRET },
        { numero: 9, nom: null, place: 8, courriel: SECRET },
      ],
      joueur: SECRET,
    });
    const reply = await t.post("etat", { info: INFO });
    expect(reply.body).toHaveProperty("friendRaids", {
      raiding: [12, 44],
      raidedBy: [
        { id: 4, name: "Vorticella", slot: 7 },
        { id: 9, name: null, slot: 8 },
      ],
    });
    expect(JSON.stringify(reply.body)).not.toContain(SECRET);
  });

  it("à côté de la sanction à voir : les deux arrivent dans la même réponse", async () => {
    const t = warned({ pilleur: [12], pille: [] });
    t.db.answer("sanction_a_voir", () => NOTICE);
    expect((await t.post("etat", { info: INFO })).body).toMatchObject({
      status: "done",
      sanction: NOTICE,
      friendRaids: { raiding: [12], raidedBy: [] },
    });
  });

  it("avant le palier des amis, et pour un ordre : rien n'est demandé", async () => {
    const t = visitor(FRIENDS_TIER - 1);
    expect((await t.post("etat", { info: INFO })).body).not.toHaveProperty("friendRaids");
    expect(t.names()).not.toContain("avertissements_ami");
    const u = visitor();
    await u.post("ordre", { id: "o-1", order: { type: "collect" } });
    expect(u.names()).not.toContain("avertissements_ami");
  });

  it.each([
    [[]],
    [{ pilleur: ["12"], pille: [] }],
    [{ pilleur: 12, pille: [] }],
    [{ pilleur: [] }],
    [{ pilleur: [], pille: [null] }],
    [{ pilleur: [], pille: [{ numero: 4, nom: "Vorticella" }] }],
    [{ pilleur: [], pille: [{ nom: "Vorticella", place: 7 }] }],
  ])("une réponse illisible %j ne coûte pas la visite ; elle est journalisée", async (found) => {
    const t = warned(found);
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.body).toHaveProperty("friendRaids", null);
    expect(t.logs).toHaveLength(1);
  });

  it("une panne ne coûte ni la visite ni la sanction à voir", async () => {
    const t = visitor();
    t.db.answer("sanction_a_voir", () => NOTICE);
    t.db.fail("avertissements_ami", { message: "panne" });
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ sanction: NOTICE, friendRaids: null });
    expect(t.logs).toEqual([{ message: "panne" }]);
  });
});

describe("/amis { compris } : la fenêtre de l'ami pillé est fermée", () => {
  it.each([
    ["fermée", true, 1],
    ["déjà fermée, finie, inconnue ou celle d'un autre", false, 0],
  ])("%s : la même réponse, et seule une vraie fermeture est mesurée", async (_, closed, count) => {
    const t = visitor();
    t.db.answer("voir_avertissement_ami", () => closed);
    expect(await t.post("amis", { compris: 4 })).toEqual({
      status: 200,
      headers: JSON_HEADERS,
      body: { status: "done" },
    });
    expect(t.db.argsOf("voir_avertissement_ami")).toEqual([
      { p_joueur: PLAYER, p_numero: 4, p_saison: 1 },
    ]);
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual(
      Array.from({ length: count }, () => ({
        p_jour: "2027-01-04",
        p_palier: FRIENDS_TIER,
        p_gestes: { [FRIEND_RAIDED_GESTURE]: 1 },
        p_plafond: GESTURE_MAX,
        p_garder_jours: GESTURE_KEEP_DAYS,
      })),
    );
  });

  it("ouvrir l'onglet Amis ou lire ses nouvelles n'éteint pas l'avertissement", async () => {
    const t = visitor();
    t.db.answer("voir_nouvelles_ami", () => null);
    t.db.answer("lire_amis", () => ({
      code: "ABC234",
      comptes: 0,
      payes: 0,
      coffres: 0,
      amis: [],
      nouvelles: [],
    }));
    expect((await t.post("amis", {})).status).toBe(200);
    expect((await t.post("amis", { vues: 31 })).status).toBe(200);
    expect(t.names()).not.toContain("voir_avertissement_ami");
  });
});
