// L'onglet « Triche » (tâche R-142c) : pour un gardien seulement, les signalements à regarder et
// le bouton « Pas de triche ». Ni adresse ni marque ne sortent ; une réponse illisible de la base
// est une panne, jamais un écran faussé.
import { describe, expect, it } from "vitest";
import { JSON_HEADERS, NOW, setup } from "./router-setup";

const COMPTE = {
  nom: "Amibe",
  palier: 4,
  zone: 1,
  place: 12,
  monde: 1,
  visiteur: true,
  role: "profite",
  pillages: 3,
};
const VUE = {
  signalements: [{ id: 7, sorte: "meme_ip_pillages", creeLe: NOW, comptes: [COMPTE] }],
  marquesDuJour: 1,
};
const READ = {
  p_joueur: "joueur-1",
  p_saison: 1,
  p_aujourdhui: "2027-01-04",
};

function cheat(guardian: boolean, view: unknown = VUE) {
  const t = setup();
  t.db.answer("lire_triche", () => (guardian ? view : null));
  t.db.answer("ecarter_signalement", () => (guardian ? true : null));
  return t;
}

describe("/triche", () => {
  it("un compte ordinaire : 403 { error: gardien }", async () => {
    const t = cheat(false);
    const reply = await t.post("triche", {});
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
    expect(t.db.argsOf("lire_triche")).toEqual([READ]);
  });

  it("un gardien : 200, les signalements de la saison et ses marques du jour", async () => {
    const t = cheat(true);
    const reply = await t.post("triche");
    expect(reply).toEqual({ status: 200, headers: JSON_HEADERS, body: VUE });
    expect(t.names()).toEqual(["getUser", "prendre_jeton", "saisons", "lire_triche"]);
    expect(t.db.argsOf("lire_triche")).toEqual([READ]);
  });

  it("« Pas de triche » : le signalement est écarté, puis la liste est relue", async () => {
    const t = cheat(true, { signalements: [], marquesDuJour: 0 });
    const reply = await t.post("triche", { ecarter: 7 });
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ signalements: [], marquesDuJour: 0 });
    expect(t.db.argsOf("ecarter_signalement")).toEqual([
      { p_joueur: "joueur-1", p_signalement: 7 },
    ]);
    const names = t.names();
    expect(names.indexOf("ecarter_signalement")).toBeLessThan(names.indexOf("lire_triche"));
  });

  it("un compte ordinaire ne peut rien écarter : 403, et rien n'est lu", async () => {
    const t = cheat(false);
    const reply = await t.post("triche", { ecarter: 7 });
    expect(reply).toEqual({ status: 403, headers: JSON_HEADERS, body: { error: "gardien" } });
    expect(t.names()).not.toContain("lire_triche");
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
    ]) {
      const t = cheat(true);
      const reply = await t.post("triche", body);
      expect(reply).toEqual({ status: 400, headers: JSON_HEADERS, body: { error: "body" } });
      expect(t.names()).toEqual(["getUser", "prendre_jeton"]);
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
    t.db.fail("lire_triche", { message: "triche" });
    expect((await t.post("triche")).status).toBe(500);
    const u = cheat(true);
    u.db.fail("ecarter_signalement", { message: "triche" });
    expect((await u.post("triche", { ecarter: 7 })).status).toBe(500);
    expect(u.names()).not.toContain("lire_triche");
    expect([...t.logs, ...u.logs]).toHaveLength(2);
  });

  it("une panne en lisant la saison : 500, journalisée, jamais « aucun signalement »", async () => {
    const t = cheat(true);
    const failure = { message: "saisons" };
    t.db.table("saisons", () => ({ data: null, error: failure }));
    const reply = await t.post("triche");
    expect(reply).toEqual({ status: 500, headers: JSON_HEADERS, body: { error: "server" } });
    expect(t.logs).toEqual([failure]);
    expect(t.names()).not.toContain("lire_triche");
  });

  it("sans saison : la liste est lue quand même, pour la saison nulle", async () => {
    const t = cheat(true, { signalements: [], marquesDuJour: 0 });
    t.noSeason();
    expect((await t.post("triche")).status).toBe(200);
    expect(t.db.argsOf("lire_triche")).toEqual([{ ...READ, p_saison: null }]);
  });
});
