// L'onglet « Triche » (tâches R-142c et R-142d) : pour un gardien seulement, les signalements à
// regarder, les sanctions de la saison, et les boutons « Pas de triche » et « Triche ». Ni
// adresse, ni marque, ni identifiant de compte ne sortent ; une réponse illisible de la base est
// une panne, jamais un écran faussé.
import { describe, expect, it } from "vitest";
import { JSON_HEADERS, NOW, setup } from "./router-setup";

const MESURES = { ecartes: 0, juges: 0, avertissements: 0, parLeJeu: 0, vues: 0, amisPilles: 0 };
const COMPTE = {
  numero: 41,
  nom: "Amibe",
  palier: 4,
  zone: 1,
  place: 12,
  monde: 1,
  visiteur: true,
  role: "profite",
  pillages: 3,
  pris: 15,
  subi: 0,
  tricheurPossible: true,
  ami: false,
};
const SANCTION = {
  id: 3,
  nom: "Amibe",
  sorte: "avertissement",
  role: "tricheur",
  etat: "en_cours",
  par: "jeu",
  creeLe: NOW,
  vue: false,
};
const VUE = {
  signalements: [{ id: 7, sorte: "meme_ip_pillages", creeLe: NOW, comptes: [COMPTE] }],
  sanctions: [SANCTION],
  mesures: MESURES,
  marquesDuJour: 1,
};
const VIDE = { signalements: [], sanctions: [], mesures: MESURES, marquesDuJour: 0 };
const READ = {
  p_joueur: "10000000-0000-4000-8000-000000000001",
  p_saison: 1,
  p_aujourdhui: "2027-01-04",
  p_ecart: 20,
};
const JUGER = {
  id: 7,
  comptes: [
    { numero: 41, verdict: "tricheur" },
    { numero: 42, verdict: "nourrissiere" },
  ],
};

function cheat(guardian: boolean, view: unknown = VUE, judged: unknown = "ok") {
  const t = setup();
  t.db.answer("lire_triche_et_amis", () => (guardian ? view : null));
  t.db.answer("ecarter_signalement", () => (guardian ? true : null));
  t.db.answer("juger_signalement", () => (guardian ? judged : null));
  return t;
}

describe("/triche", () => {
  it("un compte ordinaire : 403 { error: gardien }", async () => {
    const t = cheat(false);
    const reply = await t.post("triche", {});
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
    expect(t.db.argsOf("lire_triche_et_amis")).toEqual([READ]);
  });

  it("un gardien : 200, les signalements de la saison et ses marques du jour", async () => {
    const t = cheat(true);
    const reply = await t.post("triche");
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: VUE });
    expect(t.names()).toEqual(["prendre_jeton", "getUser", "saisons", "lire_triche_et_amis"]);
    expect(t.db.argsOf("lire_triche_et_amis")).toEqual([READ]);
  });

  it("« Pas de triche » : le signalement est écarté, puis la liste est relue", async () => {
    const t = cheat(true, VIDE);
    const reply = await t.post("triche", { ecarter: 7 });
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual(VIDE);
    expect(t.db.argsOf("ecarter_signalement")).toEqual([
      { p_joueur: "10000000-0000-4000-8000-000000000001", p_signalement: 7 },
    ]);
    const names = t.names();
    expect(names.indexOf("ecarter_signalement")).toBeLessThan(names.indexOf("lire_triche_et_amis"));
  });

  it("un compte ordinaire ne peut rien écarter : 403, et rien n'est lu", async () => {
    const t = cheat(false);
    const reply = await t.post("triche", { ecarter: 7 });
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
    expect(t.names()).not.toContain("lire_triche_et_amis");
  });

  it("« Triche » : le signalement est jugé compte par compte, à 20 % d'écart, puis relu", async () => {
    const t = cheat(true, VIDE);
    const reply = await t.post("triche", { juger: JUGER });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: VIDE });
    expect(t.db.argsOf("juger_signalement")).toEqual([
      {
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_signalement: 7,
        p_choix: JUGER.comptes,
        p_ecart: 20,
      },
    ]);
    const names = t.names();
    expect(names.indexOf("juger_signalement")).toBeLessThan(names.indexOf("lire_triche_et_amis"));
  });

  it("« Triche » rejoué sur un signalement déjà décidé : rien ne change, la liste est relue", async () => {
    const t = cheat(true, VIDE, "decide");
    const reply = await t.post("triche", { juger: JUGER });
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: VIDE });
  });

  it("« Triche » avec un choix que la base refuse : 400 { status: invalid }, rien n'est relu", async () => {
    const t = cheat(true, VUE, "choix");
    const reply = await t.post("triche", { juger: JUGER });
    expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
    expect(t.names()).not.toContain("lire_triche_et_amis");
  });

  it("un compte ordinaire ne peut rien juger : 403, et rien n'est lu", async () => {
    const t = cheat(false);
    const reply = await t.post("triche", { juger: JUGER });
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
    expect(t.names()).not.toContain("lire_triche_et_amis");
  });

  it("une erreur de la base en jugeant : 500, journalisée, rien n'est relu", async () => {
    const t = cheat(true);
    t.db.fail("juger_signalement", { message: "juger" });
    expect((await t.post("triche", { juger: JUGER })).status).toBe(500);
    expect(t.logs).toEqual([{ message: "juger" }]);
    expect(t.names()).not.toContain("lire_triche_et_amis");
  });

  it("« Triche » avec un choix que le schéma refuse : la même réponse que la base, sans elle", async () => {
    for (const juger of [
      { id: 7, comptes: [] },
      { id: 7, comptes: [{ numero: 0, verdict: "tricheur" }] },
      { id: 7, comptes: [{ numero: 41, verdict: "coupable" }] },
      { id: 7, comptes: [{ compte: "00000000-0000-4000-8000-000000000201", verdict: "tricheur" }] },
      { ...JUGER, en_plus: 1 },
      { id: 7, comptes: Array.from({ length: 22 }, () => ({ numero: 41, verdict: "tricheur" })) },
      "7",
    ]) {
      const t = cheat(true);
      const reply = await t.post("triche", { juger });
      expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { status: "invalid" } });
      expect(t.names()).toEqual(["prendre_jeton", "getUser"]);
    }
  });

  it("un corps qui ne va pas : 400, sans rien demander à la base", async () => {
    for (const body of [
      { ecarter: "7" },
      { ecarter: 0 },
      { ecarter: 1.5 },
      { ecarter: 7, autre: 1 },
      { lire: true },
      [7],
      "7",
      { juger: JUGER, ecarter: 7 },
    ]) {
      const t = cheat(true);
      const reply = await t.post("triche", body);
      expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { error: "body" } });
      expect(t.names()).toEqual(["prendre_jeton", "getUser"]);
    }
  });

  it("une réponse de la base qui porte une marque ou un champ inconnu : 500, journalisé", async () => {
    const avecMarque = {
      ...VUE,
      signalements: [{ ...VUE.signalements[0], comptes: [{ ...COMPTE, marque: "a".repeat(64) }] }],
    };
    const t = cheat(true, avecMarque);
    const reply = await t.post("triche");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toHaveLength(1);
    expect(JSON.stringify(reply.body)).not.toContain("a".repeat(64));
  });

  it("une erreur de la base : 500 { error: server }, journalisée", async () => {
    const t = cheat(true);
    t.db.fail("lire_triche_et_amis", { message: "triche" });
    expect((await t.post("triche")).status).toBe(500);
    const u = cheat(true);
    u.db.fail("ecarter_signalement", { message: "triche" });
    expect((await u.post("triche", { ecarter: 7 })).status).toBe(500);
    expect(u.names()).not.toContain("lire_triche_et_amis");
    expect([...t.logs, ...u.logs]).toHaveLength(2);
  });

  it("une panne en lisant la saison : 500, journalisée, jamais « aucun signalement »", async () => {
    const t = cheat(true);
    const failure = { message: "saisons" };
    t.db.table("saisons", () => ({ data: null, error: failure }));
    const reply = await t.post("triche");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toEqual([failure]);
    expect(t.names()).not.toContain("lire_triche_et_amis");
  });

  it("sans saison : la liste est lue quand même, pour la saison nulle", async () => {
    const t = cheat(true, VIDE);
    t.noSeason();
    expect((await t.post("triche")).status).toBe(200);
    expect(t.db.argsOf("lire_triche_et_amis")).toEqual([{ ...READ, p_saison: null }]);
  });
});
