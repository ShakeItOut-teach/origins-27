// Le comportement de la porte d'entrée du jeu, figé chemin par chemin : code HTTP, corps,
// en-têtes, appels à la base (dans l'ordre, avec leurs arguments) et travaux « après la
// réponse ». Ces tests ont été écrits d'après `supabase/functions/jeu/index.ts` avant que sa
// logique ne passe ici : ils prouvent que le remaniement n'a rien changé.
import { CROWD_MAX_TAKEN, DAY_MS, HALL_OF_FAME_LINES, HALL_OF_FAME_MEMBERS } from "@o27/core";
import {
  BALANCE,
  CHEAT,
  GESTURE_KEEP_DAYS,
  GESTURE_MAX,
  NOTIFY,
  RATE_LIMITS,
  SEASON_CLOSING,
  SEASON_DAYS,
} from "@o27/data";
import type { ServerRoute } from "@o27/data";
import { describe, expect, it } from "vitest";
import { CHAT_LIMITS } from "./chat";

import { CORS, INFO, JSON_HEADERS, MESSAGE, NOW, ORDER_ID, setup, START } from "./router-setup";

/** Le jeton de débit pris pour ce chemin, avant tout autre travail (règle B-08). */
const TOKEN = (route: ServerRoute, player = "joueur-1") => ({
  kind: "rpc",
  name: "prendre_jeton",
  args: {
    p_joueur: player,
    p_chemin: route,
    p_max: RATE_LIMITS[route].max,
    p_fenetre_ms: RATE_LIMITS[route].windowSeconds * 1000,
    p_maintenant: NOW,
  },
});

const SEASON_QUERY = (columns: string) => [
  ["select", columns],
  ["lte", "debut", new Date(NOW).toISOString()],
  ["order", "debut", { ascending: false }],
  ["limit", 1],
];

describe("la porte d'entrée : méthode et jeton", () => {
  it("OPTIONS : 200, sans corps, les seuls en-têtes CORS, aucun appel", async () => {
    const t = setup();
    const reply = await t.send("OPTIONS", "etat", null, null);
    expect(reply).toEqual({ status: 200, headers: CORS, body: null });
    expect(t.db.calls).toEqual([]);
  });

  it("une autre méthode que POST : 405 { error: method }, sans rien demander", async () => {
    const t = setup();
    const reply = await t.send("GET", "etat", null, "JETON");
    expect(reply).toEqual({ status: 405, headers: JSON_HEADERS, body: { error: "method" } });
    expect(t.db.calls).toEqual([]);
  });

  it("sans jeton : 401 { error: auth }, le jeton vide est quand même vérifié", async () => {
    const t = setup();
    const reply = await t.post("etat", null, null);
    expect(reply).toEqual({ status: 401, headers: JSON_HEADERS, body: { error: "auth" } });
    expect(t.db.calls).toEqual([{ kind: "auth", name: "getUser", args: "" }]);
  });

  it("un jeton refusé : 401 { error: auth } ; « Bearer » est retiré avant la vérification", async () => {
    const t = setup();
    const reply = await t.post("etat", null, "MAUVAIS");
    expect(reply.status).toBe(401);
    expect(reply.body).toEqual({ error: "auth" });
    expect(t.db.calls).toEqual([{ kind: "auth", name: "getUser", args: "MAUVAIS" }]);
  });
});

describe("/etat", () => {
  it("200 et l'état ; la saison, la file, la partie, la foule, puis l'écriture", async () => {
    const t = setup();
    const reply = await t.post("etat", { info: INFO });
    expect(reply.status).toBe(200);
    expect(reply.headers).toEqual(JSON_HEADERS);
    expect(reply.body).toMatchObject({
      status: "done",
      created: true,
      // Aucune saison finie : le Hall of Fame part vide, avec la foule (ADR 0111).
      state: { tier: 0, crowd: { hallOfFame: [] } },
    });
    expect(t.db.calls[1]).toEqual(TOKEN("etat"));
    expect(t.db.calls[2]).toEqual({
      kind: "from",
      name: "saisons",
      args: SEASON_QUERY("id, debut, graine"),
    });
    expect(t.names()).toEqual([
      "getUser",
      "prendre_jeton",
      "saisons",
      "attaques_dues",
      "etats_joueur",
      "prendre_place",
      "monde_de",
      "lire_foule_du_monde",
      "lire_palmares",
      "enregistrer",
      "sanction_a_voir",
      "montrer_vitrine",
      "prevoir_notifications",
      "noter_visite",
      "effacer_saisons_finies",
      "purger_signalements",
    ]);
    expect(t.db.argsOf("attaques_dues")).toEqual([
      { p_saison: 1, p_maintenant: NOW, p_joueur: "joueur-1", p_limite: 3 },
    ]);
    // La place est prise pour ce joueur, dans un monde de la taille écrite dans data ; puis la
    // foule lue est celle de son monde, bornée.
    expect(t.db.argsOf("prendre_place")).toEqual([
      { p_saison: 1, p_joueur: "joueur-1", p_taille: BALANCE.world.organisms },
    ]);
    expect(t.db.argsOf("monde_de")).toEqual([{ p_saison: 1, p_joueur: "joueur-1" }]);
    expect(t.db.argsOf("lire_foule_du_monde")).toEqual([
      { p_saison: 1, p_monde: 1, p_taille: BALANCE.world.organisms, p_prises: CROWD_MAX_TAKEN },
    ]);
    // Le Hall of Fame des saisons passées part avec la foule, borné par le moteur (ADR 0111).
    expect(t.db.argsOf("lire_palmares")).toEqual([
      { p_limite: HALL_OF_FAME_LINES, p_membres: HALL_OF_FAME_MEMBERS },
    ]);
    const written = t.db.argsOf("enregistrer")[0];
    expect(written).toMatchObject({
      p_joueur: "joueur-1",
      p_saison: 1,
      p_version_attendue: 0,
      p_ordre: null,
      p_resultat: null,
    });
  });

  it("après la réponse : la vitrine, la visite et l'effacement dû, des travaux qui ne la retardent pas", async () => {
    const t = setup();
    const reply = await t.post("etat", { info: INFO });
    expect(t.waiting).toHaveLength(4);
    await t.settle();
    const state = (reply.body as { state: { slot: number; seasonStart: number } }).state;
    const [shown] = t.db.argsOf("montrer_vitrine");
    expect(shown).toMatchObject({ p_joueur: "joueur-1", p_saison: 1, p_place: state.slot });
    expect(t.db.argsOf("noter_visite")).toEqual([
      {
        p_joueur: "joueur-1",
        p_jour: "2027-01-04",
        p_jour_saison: 4,
        p_palier: 0,
        p_puissance: expect.any(Number) as unknown,
        p_langue: "fr",
        p_appareil: "phone",
        p_installe: true,
        p_source: "discord",
        p_saison: state.seasonStart,
        p_planche: null,
      },
    ]);
    // Les instants à prévenir sur le téléphone (QV-20) : aucun au palier 0 ; c'est une visite.
    expect(t.db.argsOf("prevoir_notifications")).toEqual([
      {
        p_joueur: "joueur-1",
        p_moments: [],
        p_maintenant: NOW,
        p_visite: true,
        p_jour: "2027-01-04",
        p_fenetre_ms: NOTIFY.visitWindowMinutes * 60_000,
      },
    ]);
    expect(t.logs).toEqual([]);
  });

  it("les gestes comptés par l'appareil sont notés, sans le joueur ; sans geste, rien", async () => {
    const t = setup();
    await t.post("etat", { info: INFO, gestures: { goTo: 2 } });
    expect(t.waiting).toHaveLength(5);
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([
      {
        p_jour: "2027-01-04",
        p_palier: 0,
        p_gestes: { goTo: 2 },
        p_plafond: GESTURE_MAX,
        p_garder_jours: GESTURE_KEEP_DAYS,
      },
    ]);
    const u = setup();
    await u.post("etat", { info: INFO, gestures: { goTo: 0 } });
    expect(u.waiting).toHaveLength(4);
    await u.settle();
    expect(u.db.argsOf("noter_gestes")).toEqual([]);
  });

  it("un travail d'après la réponse qui échoue est écrit au journal, la réponse reste 200", async () => {
    const t = setup();
    const refused = { message: "refus" };
    const broken = new Error("réseau");
    t.db.fail("noter_visite", refused);
    t.db.breakDown("montrer_vitrine", broken);
    const reply = await t.post("etat");
    await t.settle();
    expect(reply.status).toBe(200);
    expect(t.logs).toEqual([broken, refused]);
  });

  it("la foule n'est lue qu'une fois par minute ; si elle manque, on joue sans elle", async () => {
    const t = setup();
    await t.post("etat");
    t.time.now += 59_000;
    await t.post("etat");
    expect(t.db.argsOf("lire_foule_du_monde")).toHaveLength(1);
    t.time.now += 2000;
    const failure = { message: "foule" };
    t.db.fail("lire_foule_du_monde", failure);
    const reply = await t.post("etat");
    expect(reply.status).toBe(200);
    expect(t.db.argsOf("lire_foule_du_monde")).toHaveLength(2);
    expect(t.logs).toEqual([failure]);
  });

  it("deux mondes, deux foules : la mémoire de la foule ne les mélange jamais", async () => {
    const t = setup();
    t.worlds.set("compte-3", 2);
    const first = await t.post("etat");
    const second = await t.post("etat", null, "COMPTE");
    const again = await t.post("etat");
    const names = (reply: { body: unknown }) =>
      (reply.body as { state: { crowd: { cards: { name: string }[] } } }).state.crowd.cards.map(
        (card) => card.name,
      );
    expect(names(first)).toEqual(["Bobus maximus"]);
    expect(names(second)).toEqual(["Carolus secundus"]);
    expect(names(again)).toEqual(["Bobus maximus"]);
    expect(
      t.db.argsOf("lire_foule_du_monde").map((args) => (args as { p_monde: number }).p_monde),
    ).toEqual([1, 2]);
  });

  it("le monde du joueur illisible : on joue sans la foule, la panne au journal", async () => {
    const t = setup();
    const failure = { message: "monde" };
    t.db.fail("monde_de", failure);
    const reply = await t.post("etat");
    expect(reply.status).toBe(200);
    expect(t.db.argsOf("lire_foule_du_monde")).toEqual([]);
    expect(t.logs).toEqual([failure]);
    t.db.answer("monde_de", () => "deux");
    expect((await t.post("etat")).status).toBe(200);
    expect(t.db.argsOf("lire_foule_du_monde")).toEqual([]);
    expect(t.logs).toHaveLength(2);
  });

  it("une panne de la base pendant la partie : 500 { error: server } et une ligne au journal", async () => {
    const t = setup();
    const failure = { message: "panne" };
    t.db.table("etats_joueur", () => ({ data: null, error: failure }));
    const reply = await t.post("etat");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toEqual([failure]);
  });

  it("une partie illisible en base : 500, jamais une partie faussée", async () => {
    const t = setup();
    t.states.set("joueur-1", { etat: {}, version: 0 });
    t.db.table("etats_joueur", () => ({ data: { etat: {}, version: "1" }, error: null }));
    const reply = await t.post("etat");
    expect(reply.status).toBe(500);
    expect(t.logs).toHaveLength(1);
  });
});

describe("la saison", () => {
  it("absente : 403 { status: closed } pour le jeu, les fils et la discussion", async () => {
    for (const route of ["etat", "ordre", "avis", "fils", "discussion"]) {
      const t = setup();
      t.noSeason();
      const reply = await t.post(route);
      expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { status: "closed" } });
      expect(t.names()).toEqual(["getUser", "prendre_jeton", "saisons"]);
    }
  });

  it("illisible : 500 { error: season } et une ligne au journal", async () => {
    const t = setup();
    const failure = { message: "saisons" };
    t.db.table("saisons", () => ({ data: null, error: failure }));
    const reply = await t.post("etat");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "season" } });
    expect(t.logs).toEqual([failure]);
  });

  it("une ligne de saison sans la forme attendue compte comme une saison illisible", async () => {
    const t = setup();
    t.db.table("saisons", () => ({ data: { id: 1 }, error: null }));
    const reply = await t.post("etat");
    expect(reply.status).toBe(500);
    expect(reply.body).toEqual({ error: "season" });
    expect(t.logs).toHaveLength(1);
  });

  it("un chemin inconnu : 404 { error: path }, sans rien lire, même sans saison", async () => {
    const t = setup();
    const reply = await t.post("ailleurs");
    expect(reply).toEqual({ status: 404, headers: JSON_HEADERS, body: { error: "path" } });
    expect(t.names()).toEqual(["getUser"]);
    t.noSeason();
    expect((await t.post("ailleurs")).status).toBe(404);
  });
});

describe("/ordre", () => {
  const harvest = { orderId: ORDER_ID, order: { type: "harvest", taps: 3 } };

  it("accepté : 200, la vitrine et l'ordre comptés après la réponse", async () => {
    const t = setup();
    const reply = await t.post("ordre", harvest);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ status: "done", outcome: { ok: true } });
    expect(t.waiting).toHaveLength(3);
    await t.settle();
    expect(t.names().slice(-3)).toEqual([
      "montrer_vitrine",
      "prevoir_notifications",
      "noter_ordre",
    ]);
    expect(t.db.argsOf("prevoir_notifications")).toMatchObject([{ p_visite: false }]);
    expect(t.db.argsOf("noter_ordre")).toEqual([
      {
        p_joueur: "joueur-1",
        p_jour: "2027-01-04",
        p_jour_saison: 4,
        p_palier: 0,
        p_type: "harvest",
        p_accepte: true,
      },
    ]);
    expect(t.db.argsOf("noter_refus")).toEqual([]);
    expect(t.db.argsOf("prendre_gisement")).toEqual([]);
  });

  it("rejoué : le même résultat, lu dans la base", async () => {
    const t = setup();
    const first = await t.post("ordre", harvest);
    const again = await t.post("ordre", harvest);
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ replayed: true });
    expect((again.body as { outcome: unknown }).outcome).toEqual(
      (first.body as { outcome: unknown }).outcome,
    );
  });

  it("refusé par les règles : 200, le motif est compté", async () => {
    const t = setup();
    const reply = await t.post("ordre", {
      orderId: ORDER_ID,
      order: { type: "build", organelle: "mitochondrion" },
    });
    await t.settle();
    const outcome = (reply.body as { outcome: { ok: boolean; error: string } }).outcome;
    expect(reply.status).toBe(200);
    expect(outcome.ok).toBe(false);
    expect(t.db.argsOf("noter_refus")).toEqual([{ p_jour: "2027-01-04", p_code: outcome.error }]);
    expect(t.names().slice(-4)).toEqual([
      "montrer_vitrine",
      "prevoir_notifications",
      "noter_refus",
      "noter_ordre",
    ]);
  });

  it("après la fermeture : 403 { status: closed }, le refus est compté", async () => {
    const t = setup();
    expect((await t.post("ordre", harvest)).status).toBe(200);
    t.time.now = START + SEASON_DAYS * DAY_MS;
    const reply = await t.post("ordre", {
      orderId: "00000000-0000-4000-8000-000000000002",
      order: { type: "harvest", taps: 1 },
    });
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { status: "closed" } });
    await t.settle();
    expect(t.db.argsOf("noter_refus")).toEqual([{ p_jour: "2027-01-28", p_code: "closed" }]);
  });

  it("mal formé : 400 { status: invalid }, rien n'est noté", async () => {
    const t = setup();
    const reply = await t.post("ordre", { n: 1 });
    expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
    expect(t.waiting).toHaveLength(0);
    expect(t.names()).toEqual(["getUser", "prendre_jeton", "saisons"]);
  });

  it("des renforts : l'attaque visée est cherchée dans la file, sa ligne est vérifiée", async () => {
    const t = setup();
    t.db.answer("trouver_attaque", () => ({ slot: "41", resolveAt: "9" }));
    const reply = await t.post("ordre", {
      orderId: ORDER_ID,
      order: {
        type: "reinforceAlly",
        attack: "00000000-0000-4000-8000-0000000000aa",
        slot: 41,
        party: { hunter: 1, armored: 0, swift: 0 },
      },
    });
    expect(reply.status).toBe(200);
    expect(t.db.argsOf("trouver_attaque")).toEqual([
      { p_attaque: "00000000-0000-4000-8000-0000000000aa", p_joueur: "joueur-1" },
    ]);
  });

  it("les attaques arrivées à leur heure sont jouées avant l'ordre", async () => {
    const t = setup();
    t.db.answer("attaques_dues", () => [
      { id: "attaque-1", attacker: "joueur-1", defender: "parti", resolveAt: "1" },
    ]);
    const reply = await t.post("ordre", harvest);
    expect(reply.status).toBe(200);
    expect(t.db.argsOf("renforts_de")).toEqual([{ p_attaque: "attaque-1" }]);
    expect(t.db.argsOf("regler_attaque")).toEqual([
      {
        p_attaque: "attaque-1",
        p_ecritures: [],
        p_resultat: null,
        p_detail: null,
        p_fenetre_ms: CHEAT.windowDays * DAY_MS,
        p_pillages: CHEAT.minRaids,
        p_marque_jours: CHEAT.markDays,
      },
    ]);
  });
});

describe("/avis", () => {
  it("200 { status: done }, gardé avec le jour de saison et la limite", async () => {
    const t = setup();
    t.db.answer("donner_avis", () => true);
    const reply = await t.post("avis", { rating: 4, text: " Bien ", lang: "fr" });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { status: "done" } });
    expect(t.db.argsOf("donner_avis")).toEqual([
      {
        p_joueur: "joueur-1",
        p_jour: "2027-01-04",
        p_jour_saison: 4,
        p_palier: 0,
        p_note: 4,
        p_texte: "Bien",
        p_langue: "fr",
        p_limite: 5,
      },
    ]);
  });

  it("vide : 400 ; au-delà de la limite : 429 ; panne : 500", async () => {
    const t = setup();
    expect((await t.post("avis", { rating: null, text: "", lang: "fr" })).status).toBe(400);
    t.db.answer("donner_avis", () => false);
    const many = await t.post("avis", { rating: 1, text: "", lang: "fr" });
    expect(many).toEqual({ status: 429, headers: JSON_HEADERS, body: { status: "tooMany" } });
    t.db.fail("donner_avis", { message: "panne" });
    const down = await t.post("avis", { rating: 1, text: "", lang: "fr" });
    expect(down).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
  });
});

describe("/musee", () => {
  it("200 { plates }, sans saison ; rien en base : une liste vide", async () => {
    const t = setup();
    t.db.answer("lire_planches", () => [{ season: 1, name: "Protomonas originis" }]);
    const reply = await t.post("musee");
    expect(reply).toEqual({
      status: 200,
      headers: JSON_HEADERS,
      body: { plates: [{ season: 1, name: "Protomonas originis" }] },
    });
    expect(t.names()).toEqual(["getUser", "prendre_jeton", "lire_planches"]);
    expect(t.db.argsOf("lire_planches")).toEqual([{ p_joueur: "joueur-1" }]);
    t.db.answer("lire_planches", () => null);
    expect((await t.post("musee")).body).toEqual({ plates: [] });
  });

  it("une erreur de la base : 500 { error: server } et le journal", async () => {
    const t = setup();
    const failure = { message: "planches" };
    t.db.fail("lire_planches", failure);
    const reply = await t.post("musee");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toEqual([failure]);
  });

  it("une base qui ne répond pas, hors du jeu : la panne remonte telle quelle", async () => {
    const t = setup();
    t.db.breakDown("lire_planches", new Error("réseau"));
    await expect(t.post("musee")).rejects.toThrow("réseau");
  });
});

describe("/fils", () => {
  it("200 et les fils du banc ; rien en base : deux listes vides", async () => {
    const t = setup();
    const feeds = { attacks: [{ id: "a-1" }], spies: [] };
    t.db.answer("lire_fils", () => feeds);
    const reply = await t.post("fils");
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: feeds });
    expect(t.db.argsOf("lire_fils")).toEqual([
      { p_joueur: "joueur-1", p_saison: 1, p_maintenant: NOW },
    ]);
    t.db.answer("lire_fils", () => null);
    expect((await t.post("fils")).body).toEqual({ attacks: [], spies: [] });
  });

  it("une erreur de la base : 500 { error: server }", async () => {
    const t = setup();
    t.db.fail("lire_fils", { message: "fils" });
    const reply = await t.post("fils");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toHaveLength(1);
  });
});

describe("/discussion", () => {
  function chat() {
    const t = setup();
    t.db.answer("lire_messages", () => [MESSAGE]);
    t.db.answer("ecrire_message", () => "ok");
    t.db.answer("signaler_message", () => true);
    t.db.answer("lire_masques", () => [HIDDEN]);
    t.db.answer("masquer_joueur", () => "ok");
    t.db.answer("demasquer_joueur", () => true);
    t.db.answer("retirer_message", () => true);
    return t;
  }
  const HIDDEN = { slot: 4, name: "Eva" };
  const READ = {
    p_saison: 1,
    p_joueur: "joueur-1",
    p_palier: CHAT_LIMITS.tier,
    p_jours: CHAT_LIMITS.keepDays,
  };

  it("lire : 200 { status: done, messages, hidden }", async () => {
    const t = chat();
    const reply = await t.post("discussion", {});
    expect(reply).toEqual({
      status: 200,
      headers: JSON_HEADERS,
      body: { status: "done", messages: [MESSAGE], hidden: [HIDDEN] },
    });
    expect(t.db.argsOf("lire_messages")).toEqual([READ]);
    expect(t.db.argsOf("lire_masques")).toEqual([
      { p_saison: 1, p_joueur: "joueur-1", p_max: CHAT_LIMITS.hideMax },
    ]);
  });

  it("masquer, ne plus masquer, retirer : la base reçoit le message, la place, les limites", async () => {
    const t = chat();
    expect((await t.post("discussion", { masquer: 7 })).status).toBe(200);
    expect(t.db.argsOf("masquer_joueur")).toEqual([
      { p_saison: 1, p_joueur: "joueur-1", p_message: 7, p_max: CHAT_LIMITS.hideMax },
    ]);
    expect((await t.post("discussion", { demasquer: 4 })).status).toBe(200);
    expect(t.db.argsOf("demasquer_joueur")).toEqual([
      { p_saison: 1, p_joueur: "joueur-1", p_place: 4 },
    ]);
    expect((await t.post("discussion", { retirer: 9 })).status).toBe(200);
    expect(t.db.argsOf("retirer_message")).toEqual([
      {
        p_saison: 1,
        p_joueur: "joueur-1",
        p_message: 9,
        p_secondes: CHAT_LIMITS.takeBackSeconds,
      },
    ]);
    // Un masque refusé (liste pleine) ne change pas la réponse : la liste dit qu'elle est pleine.
    t.db.answer("masquer_joueur", () => "plein");
    const full = await t.post("discussion", { masquer: 8 });
    expect(full.status).toBe(200);
    expect(t.names().slice(-3)).toEqual(["masquer_joueur", "lire_messages", "lire_masques"]);
    // Une place hors bornes, un identifiant négatif : refusés avant la base.
    expect((await t.post("discussion", { demasquer: -1 })).status).toBe(400);
    expect((await t.post("discussion", { retirer: 0 })).status).toBe(400);
    expect((await t.post("discussion", { masquer: 1, retirer: 1 })).status).toBe(400);
  });

  it("écrire : le message nettoyé part en base, avec le rythme permis", async () => {
    const t = chat();
    const reply = await t.post("discussion", { texte: "  Salut   à tous  " });
    expect(reply.status).toBe(200);
    expect(t.db.argsOf("ecrire_message")).toEqual([
      { ...READ, p_texte: "Salut à tous", p_par_minute: CHAT_LIMITS.perMinute },
    ]);
    expect(t.names().slice(-3)).toEqual(["ecrire_message", "lire_messages", "lire_masques"]);
  });

  it("signaler : la base reçoit le message et le seuil de masquage", async () => {
    const t = chat();
    expect((await t.post("discussion", { signaler: 1 })).status).toBe(200);
    expect(t.db.argsOf("signaler_message")).toEqual([
      {
        p_saison: 1,
        p_joueur: "joueur-1",
        p_message: 1,
        p_masquer_apres: CHAT_LIMITS.hideAfterReports,
      },
    ]);
  });

  it("vide ou mal formé : 400 ; trop vite : 429 ; sans banc : 403", async () => {
    const t = chat();
    const empty = await t.post("discussion", { texte: "   " });
    expect(empty).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
    expect((await t.post("discussion", { texte: "x", autre: 1 })).status).toBe(400);
    t.db.answer("ecrire_message", () => "trop");
    const flood = await t.post("discussion", { texte: "encore" });
    expect(flood).toEqual({ status: 429, headers: JSON_HEADERS, body: { status: "tooMany" } });
    t.db.answer("ecrire_message", () => "banc");
    const alone = await t.post("discussion", { texte: "seul" });
    expect(alone).toEqual({ status: 403, headers: JSON_HEADERS, body: { status: "closed" } });
    t.db.answer("lire_messages", () => null);
    expect((await t.post("discussion", {})).status).toBe(403);
  });

  it("une panne, ou des messages illisibles : 500 { error: server }", async () => {
    const t = chat();
    t.db.fail("lire_messages", { message: "panne" });
    const down = await t.post("discussion", {});
    expect(down).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    t.db.answer("lire_messages", () => [{ id: 1, text: "sans auteur" }]);
    expect((await t.post("discussion", {})).status).toBe(500);
    t.db.fail("ecrire_message", { message: "écriture" });
    expect((await t.post("discussion", { texte: "x" })).status).toBe(500);
    t.db.fail("signaler_message", { message: "signal" });
    expect((await t.post("discussion", { signaler: 2 })).status).toBe(500);
    t.db.answer("signaler_message", () => true);
    t.db.answer("lire_masques", () => [{ slot: "4", name: "Eva" }]);
    expect((await t.post("discussion", {})).status).toBe(500);
    expect(t.logs).toHaveLength(5);
  });
});

describe("/stats", () => {
  const NOTIFY_STATS = {
    jours: [
      { sorte: "build", envoyees: 5, visites: 2, abonnements: 3, desabonnements: 1, perdues: 0 },
    ],
    abonnes: { build: 2 },
  };

  function stats(guardian: boolean) {
    const t = setup();
    t.db.answer("statistiques", () => (guardian ? { joueurs: 3 } : null));
    t.db.answer("statistiques_ocean", () => ({ humains: 2 }));
    t.db.answer("statistiques_combats", () => ({ attaques: 1 }));
    t.db.answer("statistiques_alliances", () => ({ messages7j: 2 }));
    t.db.answer("statistiques_cloture", () => ({ figees: 4 }));
    t.db.answer("statistiques_terre", () => ({ landRank: { nombre: 2, quantite: 0 } }));
    t.db.answer("statistiques_heros", () => ({ "chests:opened": { nombre: 5, quantite: 30 } }));
    t.db.answer("statistiques_gestes", () => [
      { jour: "2027-01-04", palier: 0, geste: "goTo", nombre: 4 },
    ]);
    t.db.answer("lire_stats_notifications", () => NOTIFY_STATS);
    t.db.answer("lire_stats_demenagements", () => ({ donne: 3, parti: 2, conflit: 1 }));
    return t;
  }

  it("un compte ordinaire : 403 { error: gardien }, rien d'autre n'est lu", async () => {
    const t = stats(false);
    const reply = await t.post("stats");
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
    expect(t.names()).toEqual(["getUser", "prendre_jeton", "statistiques"]);
    expect(t.db.argsOf("statistiques")).toEqual([
      { p_joueur: "joueur-1", p_aujourdhui: "2027-01-04" },
    ]);
  });

  it("un gardien : 200, les chiffres et le monde partagé de la saison en cours", async () => {
    const t = stats(true);
    const reply = await t.post("stats");
    expect(reply).toEqual({
      status: 200,
      headers: JSON_HEADERS,
      body: {
        stats: {
          joueurs: 3,
          ocean: { humains: 2 },
          combats: { attaques: 1 },
          alliances: { messages7j: 2 },
          cloture: { figees: 4 },
          terre: { landRank: { nombre: 2, quantite: 0 } },
          heros: { "chests:opened": { nombre: 5, quantite: 30 } },
          gestes: [{ jour: "2027-01-04", palier: 0, geste: "goTo", nombre: 4 }],
          notifications: NOTIFY_STATS,
          demenagements: { donne: 3, parti: 2, conflit: 1 },
        },
      },
    });
    expect(t.db.calls[3]).toEqual({ kind: "from", name: "saisons", args: SEASON_QUERY("id") });
    const day = { p_joueur: "joueur-1", p_saison: 1, p_aujourdhui: "2027-01-04" };
    expect(t.db.argsOf("statistiques_ocean")).toEqual([day]);
    expect(t.db.argsOf("statistiques_combats")).toEqual([day]);
    expect(t.db.argsOf("statistiques_alliances")).toEqual([{ p_joueur: "joueur-1", p_saison: 1 }]);
    // La clôture de la saison (R-139, tâche A4).
    expect(t.db.argsOf("statistiques_cloture")).toEqual([
      { p_joueur: "joueur-1", p_saison: 1, p_essais: SEASON_CLOSING.attempts },
    ]);
    // La terre ferme (ADR 0115) : les mesures de la saison.
    expect(t.db.argsOf("statistiques_terre")).toEqual([{ p_joueur: "joueur-1", p_saison: 1 }]);
    // Les héros (ADR 0135) : les mesures de la saison.
    expect(t.db.argsOf("statistiques_heros")).toEqual([{ p_joueur: "joueur-1", p_saison: 1 }]);
    // Les gestes ne dépendent pas de la saison : des totaux par jour.
    expect(t.db.argsOf("statistiques_gestes")).toEqual([
      { p_joueur: "joueur-1", p_aujourdhui: "2027-01-04" },
    ]);
    // Les notifications (QV-20) : les 7 derniers jours.
    expect(t.db.argsOf("lire_stats_notifications")).toEqual([{ p_depuis: "2026-12-28" }]);
    // Les déménagements vers la nouvelle adresse (ADR 0132) : les 30 derniers jours.
    expect(t.db.argsOf("lire_stats_demenagements")).toEqual([{ p_depuis: "2026-12-05" }]);
  });

  it("sans saison, ou une partie des chiffres en panne : le reste suffit", async () => {
    const t = stats(true);
    t.noSeason();
    const alone = await t.post("stats");
    expect(alone.body).toEqual({
      stats: {
        joueurs: 3,
        ocean: null,
        combats: null,
        alliances: null,
        cloture: null,
        terre: null,
        heros: null,
        gestes: [{ jour: "2027-01-04", palier: 0, geste: "goTo", nombre: 4 }],
        notifications: NOTIFY_STATS,
        demenagements: { donne: 3, parti: 2, conflit: 1 },
      },
    });
    expect(t.names()).toEqual([
      "getUser",
      "prendre_jeton",
      "statistiques",
      "saisons",
      "statistiques_gestes",
      "lire_stats_notifications",
      "lire_stats_demenagements",
    ]);

    const u = stats(true);
    const failure = { message: "ocean" };
    u.db.fail("statistiques_ocean", failure);
    u.db.fail("statistiques_combats", failure);
    u.db.fail("statistiques_alliances", failure);
    u.db.fail("statistiques_cloture", failure);
    u.db.fail("statistiques_terre", failure);
    u.db.fail("statistiques_heros", failure);
    u.db.fail("statistiques_gestes", failure);
    u.db.fail("lire_stats_notifications", failure);
    u.db.fail("lire_stats_demenagements", failure);
    const partial = await u.post("stats");
    expect(partial.status).toBe(200);
    expect(partial.body).toEqual({
      stats: {
        joueurs: 3,
        ocean: null,
        combats: null,
        alliances: null,
        cloture: null,
        terre: null,
        heros: null,
        gestes: null,
        notifications: null,
        demenagements: null,
      },
    });
    expect(u.logs).toEqual(Array.from({ length: 9 }, () => failure));
  });

  it("une erreur de la base : 500 { error: server }", async () => {
    const t = stats(true);
    t.db.fail("statistiques", { message: "stats" });
    const reply = await t.post("stats");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toHaveLength(1);
  });
});

describe("/reprendre", () => {
  it("la partie d'un compte anonyme, prouvée par son jeton, est amenée : 200 { moved }", async () => {
    const t = setup();
    t.db.answer("transferer", () => true);
    const reply = await t.post("reprendre", { ancien: "ANCIEN" }, "COMPTE");
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { moved: true } });
    expect(t.db.calls).toEqual([
      { kind: "auth", name: "getUser", args: "COMPTE" },
      TOKEN("reprendre", "compte-3"),
      { kind: "auth", name: "getUser", args: "ANCIEN" },
      { kind: "rpc", name: "transferer", args: { p_de: "anonyme-2", p_vers: "compte-3" } },
    ]);
    t.db.answer("transferer", () => null);
    const again = await t.post("reprendre", { ancien: "ANCIEN" }, "COMPTE");
    expect(again.body).toEqual({ moved: false });
  });

  it("vers un compte anonyme : 200 { moved: false }, rien ne bouge", async () => {
    // Une partie ne part que vers un compte lié à un e-mail : jamais vers un compte de visiteur,
    // qu'un lien piégé aurait pu poser sur l'appareil.
    const t = setup();
    t.db.answer("transferer", () => true);
    const reply = await t.post("reprendre", { ancien: "ANCIEN" });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { moved: false } });
    expect(t.db.argsOf("transferer")).toEqual([]);
  });

  it("le même compte, ou un compte avec e-mail : 200 { moved: false }, rien ne bouge", async () => {
    // Le compte d'arrivée a un e-mail : seules ces deux gardes-là peuvent refuser.
    const t = setup();
    t.db.answer("transferer", () => true);
    const same = await t.post("reprendre", { ancien: "COMPTE" }, "COMPTE");
    expect(same.body).toEqual({ moved: false });
    const linked = await t.post("reprendre", { ancien: "AUTRE" }, "COMPTE");
    expect(linked.body).toEqual({ moved: false });
    expect(t.db.argsOf("transferer")).toEqual([]);
  });

  it("un ancien jeton faux ou absent : 400 { error: ancien }", async () => {
    const t = setup();
    const wrong = await t.post("reprendre", { ancien: "FAUX" });
    expect(wrong).toEqual({ status: 400, headers: JSON_HEADERS, body: { error: "ancien" } });
    await t.post("reprendre", null);
    await t.post("reprendre", { ancien: 12 });
    expect(t.db.calls.filter((call) => call.name === "getUser").map((call) => call.args)).toEqual([
      "JETON",
      "FAUX",
      "JETON",
      "",
      "JETON",
      "12",
    ]);
  });

  it("une erreur de la base : 500 { error: server }", async () => {
    const t = setup();
    t.db.fail("transferer", { message: "transfert" });
    const reply = await t.post("reprendre", { ancien: "ANCIEN" }, "COMPTE");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toHaveLength(1);
  });
});

describe("/supprimer", () => {
  it("sans confirmation : 400 { error: confirm }, rien n'est effacé", async () => {
    const t = setup();
    for (const body of [null, {}, { confirm: "oui" }]) {
      const reply = await t.post("supprimer", body);
      expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { error: "confirm" } });
    }
    expect(t.names()).not.toContain("deleteUser");
  });

  it("avec confirmation : 200 { deleted: true }, le compte du joueur est effacé", async () => {
    const t = setup();
    const reply = await t.post("supprimer", { confirm: true });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: { deleted: true } });
    expect(t.db.calls).toEqual([
      { kind: "auth", name: "getUser", args: "JETON" },
      TOKEN("supprimer"),
      { kind: "auth", name: "deleteUser", args: "joueur-1" },
    ]);
  });

  it("une erreur : 500 { error: server }", async () => {
    const t = setup();
    const failure = { message: "suppression" };
    t.auth.failDelete(failure);
    const reply = await t.post("supprimer", { confirm: true });
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toEqual([failure]);
  });
});
