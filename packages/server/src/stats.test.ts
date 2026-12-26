// Le chemin `/stats`, figé comme les autres chemins de la porte d'entrée (`router.test.ts`) :
// code HTTP, corps et appels à la base. Pour un gardien seulement ; une partie des chiffres en
// panne ne fait pas tomber le reste.
import { SEASON_CLOSING } from "@o27/data";
import { describe, expect, it } from "vitest";
import { JSON_HEADERS, NOW, setup } from "./router-setup";

const SEASON_QUERY = (columns: string) => [
  ["select", columns],
  ["lte", "debut", new Date(NOW).toISOString()],
  ["order", "debut", { ascending: false }],
  ["limit", 1],
];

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
    t.db.answer("statistiques_reserve", () => ({ "early:above": { nombre: 4, quantite: 5 } }));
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
    expect(t.names()).toEqual(["prendre_jeton", "getUser", "statistiques"]);
    expect(t.db.argsOf("statistiques")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_aujourdhui: "2027-01-04" },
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
          reserve: { "early:above": { nombre: 4, quantite: 5 } },
          gestes: [{ jour: "2027-01-04", palier: 0, geste: "goTo", nombre: 4 }],
          notifications: NOTIFY_STATS,
          demenagements: { donne: 3, parti: 2, conflit: 1 },
        },
      },
    });
    expect(t.db.calls[3]).toEqual({ kind: "from", name: "saisons", args: SEASON_QUERY("id") });
    const day = {
      p_joueur: "10000000-0000-4000-8000-000000000001",
      p_saison: 1,
      p_aujourdhui: "2027-01-04",
    };
    expect(t.db.argsOf("statistiques_ocean")).toEqual([day]);
    expect(t.db.argsOf("statistiques_combats")).toEqual([day]);
    expect(t.db.argsOf("statistiques_alliances")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_saison: 1 },
    ]);
    // La clôture de la saison (R-139, tâche A4).
    expect(t.db.argsOf("statistiques_cloture")).toEqual([
      {
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_saison: 1,
        p_essais: SEASON_CLOSING.attempts,
      },
    ]);
    // La terre ferme (ADR 0115) : les mesures de la saison.
    expect(t.db.argsOf("statistiques_terre")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_saison: 1 },
    ]);
    // Les héros (ADR 0135) : les mesures de la saison.
    expect(t.db.argsOf("statistiques_heros")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_saison: 1 },
    ]);
    // La réserve de départ (ADR 0141) : les mesures de la saison.
    expect(t.db.argsOf("statistiques_reserve")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_saison: 1 },
    ]);
    // Les gestes ne dépendent pas de la saison : des totaux par jour.
    expect(t.db.argsOf("statistiques_gestes")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_aujourdhui: "2027-01-04" },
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
        reserve: null,
        gestes: [{ jour: "2027-01-04", palier: 0, geste: "goTo", nombre: 4 }],
        notifications: NOTIFY_STATS,
        demenagements: { donne: 3, parti: 2, conflit: 1 },
      },
    });
    expect(t.names()).toEqual([
      "prendre_jeton",
      "getUser",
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
    u.db.fail("statistiques_reserve", failure);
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
        reserve: null,
        gestes: null,
        notifications: null,
        demenagements: null,
      },
    });
    expect(u.logs).toEqual(Array.from({ length: 10 }, () => failure));
  });

  it("une erreur de la base : 500 { error: server }", async () => {
    const t = stats(true);
    t.db.fail("statistiques", { message: "stats" });
    const reply = await t.post("stats");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toHaveLength(1);
  });
});
