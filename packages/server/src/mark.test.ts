// La marque brouillée de l'adresse IP (tâche R-142b, ADR 0054, section 5) : ce qu'en fait le
// serveur, et ce qu'il n'en fait jamais (la garder, la journaliser, la renvoyer au joueur).
import { DAY_MS, createPlayer, serializeState } from "@o27/core";
import { CHEAT, elementTier } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeAuth, createFakeDb, signedToken } from "./fake-db";
import { addressFrom, markOf } from "./mark";
import type { Signer } from "./mark";
import { createGame } from "./router";

const START = Date.UTC(2027, 0, 1);
const NOW = START + 3 * DAY_MS + 3_600_000;
const KEY = "cle-secrete-du-serveur";
const ADDRESS = "203.0.113.7";

/** Le calcul de la plateforme (`crypto.subtle`), le même que celui de la fonction Supabase. */
function isSigner(value: unknown): value is Signer {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "sign") === "function" &&
    typeof Reflect.get(value, "importKey") === "function"
  );
}
const found: unknown = Reflect.get(Reflect.get(globalThis, "crypto") ?? {}, "subtle");
if (!isSigner(found)) throw new Error("crypto.subtle manque");
const SIGNER: Signer = found;
const markWith = (key: string, address: string) => markOf(SIGNER, key, address);

describe("l'adresse posée par le relais", () => {
  it("une adresse IPv4 ou IPv6, sans espaces", () => {
    expect(addressFrom("203.0.113.7")).toBe("203.0.113.7");
    expect(addressFrom(" 203.0.113.7 ")).toBe("203.0.113.7");
    expect(addressFrom("2001:db8::1")).toBe("2001:db8::1");
  });

  it("rien si l'en-tête manque, est vide, trop long ou n'est pas une adresse", () => {
    expect(addressFrom(null)).toBeNull();
    expect(addressFrom("")).toBeNull();
    expect(addressFrom("203.0.113.7, 10.0.0.1")).toBeNull();
    expect(addressFrom("1".repeat(46))).toBeNull();
    expect(addressFrom("<script>")).toBeNull();
    expect(addressFrom("exemple.fr")).toBeNull();
  });
});

describe("la marque", () => {
  it("la même adresse et la même clé donnent la même marque, de 64 signes", async () => {
    const mark = await markWith(KEY, ADDRESS);
    expect(mark).toMatch(/^[0-9a-f]{64}$/);
    expect(await markWith(KEY, ADDRESS)).toBe(mark);
  });

  it("une autre adresse ou une autre clé donnent une autre marque", async () => {
    const mark = await markWith(KEY, ADDRESS);
    expect(await markWith(KEY, "203.0.113.8")).not.toBe(mark);
    expect(await markWith("une-autre-cle-secrete", ADDRESS)).not.toBe(mark);
  });

  it("c'est l'empreinte HMAC-SHA-256 de « ip: » suivi de l'adresse, faite avec la clé", async () => {
    // Valeur calculée à part, avec un autre outil que celui du test.
    expect(await markWith(KEY, ADDRESS)).toBe(
      "474f95415b5490e5fa7e57b4fe6580a77cbdd457aa0002377866d95025fb0d28",
    );
  });

  it("une clé trop courte ou une adresse douteuse : aucune marque plutôt qu'une marque faible", async () => {
    expect(await markWith("courte", ADDRESS)).toBeNull();
    expect(await markWith("", ADDRESS)).toBeNull();
    expect(await markWith(KEY, "exemple.fr")).toBeNull();
  });
});

const ACCOUNTS = { JETON: { id: "10000000-0000-4000-8000-000000000001", is_anonymous: true } };

/** Une partie neuve, servie par une fausse base, avec ou sans clé de marque. */
function setup(markKey?: string, signer: Signer = SIGNER) {
  const db = createFakeDb();
  const logs: unknown[] = [];
  let version = 0;
  db.seasons(() => [{ id: 1, debut: new Date(START).toISOString(), graine: 27 }]);
  db.table("etats_joueur", () => ({ data: null, error: null }));
  db.table("ordres", () => ({ data: null, error: null }));
  db.answer("prendre_jeton", () => true);
  db.answer("accueillir_joueur", () => ({ place: 0, naissance: null, hote: null }));
  db.answer("monde_de", () => 1);
  db.answer("lire_annonces_heros", () => []);
  db.answer("lire_foule_du_monde", () => ({ cards: [], taken: {} }));
  // Le Hall of Fame des saisons passées part avec la foule (ADR 0111).
  db.answer("lire_palmares", () => []);
  db.answer("attaques_dues", () => []);
  db.answer("enregistrer", () => version++ === 0);
  // Une visite lance aussi l'effacement des saisons finies (R-139, tâche A2).
  db.answer("effacer_saisons_finies", () => 0);
  db.answer("purger_signalements", () => 0);
  db.answer("purger_sanctions", () => 0);
  db.answer("purger_nouvelles_ami", () => 0);
  db.answer("purger_demandes_ami", () => 0);
  db.answer("demandes_ami_recues", () => 0);
  db.answer("purger_visiteurs", () => 0);
  db.answer("compter_rythmes", () => 0);
  db.answer("purger_noms", () => 0);
  db.answer("purger_signalements_nom", () => 0);
  db.answer("noms_caches", () => []);
  for (const name of [
    "noter_visite",
    "montrer_vitrine",
    "prevoir_notifications",
    "noter_marque",
    "sanction_a_voir",
  ]) {
    db.answer(name, () => null);
  }
  const game = createGame({
    db,
    auth: createFakeAuth(db.calls, ACCOUNTS),
    clock: () => NOW,
    newSeed: () => 42,
    log: (error) => logs.push(error),
    waitUntil: () => undefined,
    signer,
    ...(markKey === undefined ? {} : { markKey }),
  });
  const visit = (route: string, address: string | null) =>
    game({
      method: "POST",
      path: `/functions/v1/jeu/${route}`,
      authorization: `Bearer ${signedToken(ACCOUNTS, "JETON")}`,
      address,
      body: () => Promise.resolve(null),
    });
  return { db, logs, visit };
}

describe("/etat garde la marque du jour", () => {
  it("avant de répondre : le joueur, le jour du serveur, la marque, et 30 jours de garde", async () => {
    const t = setup(KEY);
    const reply = await t.visit("etat", ADDRESS);
    expect(reply.status).toBe(200);
    const mark = await markWith(KEY, ADDRESS);
    expect(t.db.argsOf("noter_marque")).toEqual([
      {
        p_joueur: "10000000-0000-4000-8000-000000000001",
        p_jour: "2027-01-04",
        p_marque: mark,
        p_garder_jours: CHEAT.markDays,
        p_saison: 1,
      },
    ]);
    // Écrite après la partie, avant la réponse : jamais dans un travail qui peut se perdre.
    const names = t.db.calls.map((call) => call.name);
    expect(names.indexOf("noter_marque")).toBeGreaterThan(names.indexOf("enregistrer"));
    // Ni l'adresse ni la marque ne partent vers le joueur.
    expect(reply.body).not.toContain(ADDRESS);
    expect(reply.body).not.toContain(mark);
  });

  it("sans adresse, ou sans clé, rien n'est gardé", async () => {
    const noAddress = setup(KEY);
    expect((await noAddress.visit("etat", null)).status).toBe(200);
    expect(noAddress.db.argsOf("noter_marque")).toEqual([]);
    const noKey = setup();
    expect((await noKey.visit("etat", ADDRESS)).status).toBe(200);
    expect(noKey.db.argsOf("noter_marque")).toEqual([]);
  });

  it("les ordres ne gardent pas de marque : une par visite suffit", async () => {
    const t = setup(KEY);
    await t.visit("ordre", ADDRESS);
    expect(t.db.argsOf("noter_marque")).toEqual([]);
  });

  it("une marque qui ne s'écrit pas ne coûte pas la visite ; l'erreur est journalisée", async () => {
    const refused = setup(KEY);
    refused.db.fail("noter_marque", { code: "XX000" });
    expect((await refused.visit("etat", ADDRESS)).status).toBe(200);
    expect(refused.logs).toEqual([{ code: "XX000" }]);

    const broken = setup(KEY);
    broken.db.breakDown("noter_marque", new Error("coupure"));
    expect((await broken.visit("etat", ADDRESS)).status).toBe(200);
    expect(broken.logs).toHaveLength(1);
  });

  describe("au palier des amis", () => {
    const withFriends = () => {
      const t = setup(KEY);
      const born = createPlayer(7, START, NOW, { worldSeed: 27, slot: 3 });
      const played = serializeState({ ...born, tier: elementTier("friends") });
      const etat = JSON.parse(played) as unknown;
      t.db.table("etats_joueur", () => ({ data: { etat, version: 0 }, error: null }));
      t.db.answer("compter_amis", () => null);
      t.db.answer("coffres_ami", () => 0);
      t.db.answer("avertissements_ami", () => null);
      return t;
    };

    it("la marque de la visite est écrite avant de compter les amis", async () => {
      const t = withFriends();
      const before: string[] = [];
      t.db.answer("noter_marque", () => {
        before.push(...t.db.calls.map((call) => call.name));
        return null;
      });
      expect((await t.visit("etat", ADDRESS)).status).toBe(200);
      expect(before).toContain("noter_marque");
      expect(before).not.toContain("compter_amis");
      expect(t.db.argsOf("compter_amis")).toHaveLength(1);
    });

    it("une marque en panne n'empêche pas de compter les amis", async () => {
      const t = withFriends();
      t.db.fail("noter_marque", { code: "XX000" });
      expect((await t.visit("etat", ADDRESS)).status).toBe(200);
      expect(t.db.argsOf("compter_amis")).toHaveLength(1);
      expect(t.logs).toEqual([{ code: "XX000" }]);
    });
  });

  it("un calcul de marque qui échoue ne coûte pas la visite ; l'erreur est journalisée", async () => {
    const broken: Signer = {
      importKey: () => Promise.reject(new Error("calcul en panne")),
      sign: () => Promise.reject(new Error("calcul en panne")),
    };
    const t = setup(KEY, broken);
    expect((await t.visit("etat", ADDRESS)).status).toBe(200);
    expect(t.db.argsOf("noter_marque")).toEqual([]);
    expect(t.logs).toHaveLength(1);
  });
});
