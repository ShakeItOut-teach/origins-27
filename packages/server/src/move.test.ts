// Le déménagement vers la nouvelle adresse (ADR 0132), par la porte d'entrée du jeu : l'ancienne
// adresse confie sa session, liée à l'appareil d'arrivée ; la nouvelle la prend avec le code et
// le secret de l'appareil, ou l'ancienne la reprend. La
// base est simulée ici, ligne par ligne, comme les fonctions des migrations (testées pour de bon
// dans `supabase/tests`) ;
// le chiffrement est le vrai, celui de la plateforme.
import { RATE_LIMITS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeAuth, createFakeDb, signedToken } from "./fake-db";
import { MOVE_CODE_MS, readMoveRequest } from "./move";
import type { MoveCrypto } from "./move";
import { platformCrypto, platformSubtle } from "./push.fixture";
import { toB64url, utf8 } from "./push";
import { createGame } from "./router";

const NOW = Date.UTC(2027, 0, 3);
const DAY = 86_400_000;
const REFRESH = "rafraichir-ancien_1";
/** Le secret de l'appareil d'arrivée, et l'empreinte que l'ancienne adresse en reçoit. */
const PROOF = "S3cret-de-l-appareil_0123456789abcdefghijkl";
/** Le secret d'un autre appareil, celui d'un piégeur. */
const OTHER_PROOF = "Autre-appareil_0123456789abcdefghijklmnopqr";
const moveCrypto: MoveCrypto = {
  subtle: platformSubtle as MoveCrypto["subtle"],
  random: platformCrypto.random,
};
const DEVICE = toB64url(new Uint8Array(await moveCrypto.subtle.digest("SHA-256", utf8(PROOF))));

interface Row {
  joueur: string;
  appareil: string;
  cree: number;
  secret: string;
  expire: number;
  etat: "attente" | "parti" | "annule";
  prisPar: string | null;
  departSu: boolean;
}

/** Les comptes connus : l'ancien (anonyme), des visiteurs neufs, et des comptes qui ont joué. */
const ACCOUNTS = {
  ANCIEN: { id: "60000000-0000-4000-8000-000000000001", is_anonymous: true },
  NEUF: { id: "70000000-0000-4000-8000-000000000001", is_anonymous: true },
  NEUF2: { id: "80000000-0000-4000-8000-000000000001", is_anonymous: true },
  JOUE: { id: "90000000-0000-4000-8000-000000000001", is_anonymous: true },
  NOMME: { id: "b0000000-0000-4000-8000-000000000001", is_anonymous: true },
  MAIL: { id: "a0000000-0000-4000-8000-000000000001", is_anonymous: false },
} as const;
const KEPT: readonly string[] = [ACCOUNTS.JOUE.id, ACCOUNTS.MAIL.id, ACCOUNTS.NOMME.id];

/** Sans le secret de l'appareil : rien n'est pris ; un code en attente est annulé pour de bon. */
function endOf(row: Row, now: number): unknown {
  if (row.etat === "parti") return { etat: "deja" };
  if (row.etat === "annule") return { etat: "annule" };
  Object.assign(row, { etat: "annule", secret: "" });
  return { etat: row.expire > now ? "annule" : "expire" };
}

function takeRow(
  rows: Map<string, Row>,
  kept: ReadonlySet<string>,
  a: Readonly<Record<string, unknown>>,
): unknown {
  const row = rows.get(String(a.p_empreinte));
  const now = Number(a.p_maintenant);
  const caller = String(a.p_joueur);
  if (row === undefined) return { etat: "inconnu" };
  if (row.appareil !== a.p_appareil) return endOf(row, now);
  const close = (etat: Row["etat"], prisPar: string | null, secret: string): void => {
    Object.assign(row, { etat, prisPar, secret });
  };
  if (row.etat === "parti") {
    if (row.prisPar === caller && row.secret !== "" && row.cree > now - DAY) {
      if (kept.has(caller) && !row.departSu) {
        close("annule", null, "");
        return { etat: "conflit" };
      }
      return { etat: "parti", secret: row.secret };
    }
    return row.joueur === caller ? { etat: "meme" } : { etat: "deja" };
  }
  if (row.etat === "annule") return { etat: "annule" };
  if (row.expire <= now) {
    close("annule", null, "");
    return { etat: "expire" };
  }
  if (row.joueur === caller) {
    close("parti", caller, "");
    return { etat: "meme" };
  }
  if (kept.has(caller)) {
    close("annule", null, "");
    return { etat: "conflit" };
  }
  close("parti", caller, row.secret);
  return { etat: "parti", secret: row.secret };
}

function keepRow(rows: Map<string, Row>, a: Readonly<Record<string, unknown>>): unknown {
  const row = rows.get(String(a.p_empreinte));
  if (row === undefined || row.joueur !== a.p_joueur) return "inconnu";
  if (row.etat === "parti") {
    row.departSu = true;
    return "parti";
  }
  if (row.etat === "attente" && row.expire > Number(a.p_maintenant)) return "attente";
  Object.assign(row, { etat: "annule", secret: "" });
  return "garde";
}

function setup(withCrypto = true) {
  const db = createFakeDb();
  const rows = new Map<string, Row>();
  const kept = new Set(KEPT);
  const time = { now: NOW };
  const logs: unknown[] = [];
  db.answer("donner_demenagement", (a) => {
    for (const row of rows.values()) {
      if (row.joueur === a.p_joueur && row.etat === "attente") row.etat = "annule";
    }
    rows.set(String(a.p_empreinte), {
      joueur: String(a.p_joueur),
      appareil: String(a.p_appareil),
      cree: Number(a.p_maintenant),
      secret: String(a.p_secret),
      expire: Number(a.p_maintenant) + Number(a.p_duree_ms),
      etat: "attente",
      prisPar: null,
      departSu: false,
    });
    return null;
  });
  db.answer("prendre_demenagement", (a) => takeRow(rows, kept, a));
  db.answer("reprendre_demenagement", (a) => keepRow(rows, a));
  const game = createGame({
    db,
    auth: createFakeAuth(db.calls, ACCOUNTS),
    clock: () => time.now,
    newSeed: () => 1,
    log: (error) => logs.push(error),
    waitUntil: () => undefined,
    ...(withCrypto ? { move: moveCrypto } : {}),
  });
  async function post(body: unknown, token: string) {
    const reply = await game({
      method: "POST",
      path: "/functions/v1/jeu/demenagement",
      authorization: `Bearer ${signedToken(ACCOUNTS, token)}`,
      body: () => Promise.resolve(body),
    });
    return {
      status: reply.status,
      body: reply.body === null ? null : (JSON.parse(reply.body) as unknown),
    };
  }
  /** L'ancienne adresse confie sa session, pour l'appareil `device` : le code reçu. */
  async function give(token = "ANCIEN", device = DEVICE): Promise<string> {
    const reply = await post({ donner: REFRESH, appareil: device }, token);
    const body = reply.body as { code?: unknown };
    if (reply.status !== 200 || typeof body.code !== "string") throw new Error("pas de code");
    return body.code;
  }
  /** La nouvelle adresse présente le code, avec le secret de son appareil. */
  function take(code: string, token: string, proof = PROOF) {
    return post({ prendre: code, preuve: proof }, token);
  }
  return { db, rows, kept, time, logs, post, give, take };
}

describe("le corps de /demenagement", () => {
  it("une des trois formes, champ pour champ, de la bonne forme", () => {
    const code = "A".repeat(43);
    expect(readMoveRequest({ donner: "abc.DEF-1_2", appareil: code })).toEqual({
      action: "give",
      refresh: "abc.DEF-1_2",
      device: code,
    });
    expect(readMoveRequest({ prendre: code, preuve: PROOF })).toEqual({
      action: "take",
      code,
      proof: PROOF,
    });
    expect(readMoveRequest({ reprendre: code })).toEqual({ action: "keep", code });
    for (const wrong of [
      null,
      [],
      "texte",
      {},
      { donner: REFRESH },
      { donner: "", appareil: code },
      { donner: "a b", appareil: code },
      { donner: "x".repeat(1001), appareil: code },
      { donner: 12, appareil: code },
      { donner: REFRESH, appareil: "court" },
      { donner: REFRESH, appareil: code, autre: 1 },
      { prendre: code },
      { prendre: "A".repeat(42), preuve: PROOF },
      { prendre: `${"A".repeat(42)}=`, preuve: PROOF },
      { prendre: code, preuve: "court" },
      { prendre: code, preuve: 12 },
      { reprendre: "court" },
      { prendre: code, reprendre: code },
      { reprendre: code, preuve: PROOF },
      { inconnu: code },
    ]) {
      expect(readMoveRequest(wrong)).toBeNull();
    }
  });

  it("un corps faux répond 400 { status: invalid }, sans toucher à la base", async () => {
    const t = setup();
    expect(await t.post({ prendre: "court", preuve: PROOF }, "NEUF")).toEqual({
      status: 400,
      body: { status: "invalid" },
    });
    expect(t.db.calls.map((call) => call.name)).toEqual(["prendre_jeton", "getUser"]);
  });
});

describe("/demenagement : donner", () => {
  it("un code de 32 octets ; la base n'a que son empreinte et la session chiffrée", async () => {
    const t = setup();
    const code = await t.give();
    expect(code).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const [args] = t.db.argsOf("donner_demenagement") as Record<string, unknown>[];
    expect(args).toMatchObject({
      p_joueur: "60000000-0000-4000-8000-000000000001",
      p_appareil: DEVICE,
      p_maintenant: NOW,
      p_duree_ms: MOVE_CODE_MS,
    });
    expect(args?.p_empreinte).toMatch(/^[0-9a-f]{64}$/);
    const stored = JSON.stringify(args);
    expect(stored).not.toContain(code);
    expect(stored).not.toContain(REFRESH);
    expect(stored).not.toContain(signedToken(ACCOUNTS, "ANCIEN"));
  });

  it("deux codes ne se ressemblent pas", async () => {
    const t = setup();
    expect(await t.give()).not.toBe(await t.give());
  });

  it("le jeton de débit est pris avant tout (règle B-08)", async () => {
    const t = setup();
    await t.give();
    expect(t.db.calls[0]).toMatchObject({
      name: "prendre_jeton",
      args: { p_chemin: "demenagement", p_max: RATE_LIMITS.demenagement.max },
    });
  });
});

describe("/demenagement : prendre", () => {
  it("un visiteur neuf prend la session de l'ancienne adresse, une seule fois", async () => {
    const t = setup();
    const code = await t.give();
    const taken = await t.take(code, "NEUF");
    expect(taken).toEqual({
      status: 200,
      body: {
        status: "moved",
        session: { access: signedToken(ACCOUNTS, "ANCIEN"), refresh: REFRESH },
      },
    });
    // Rejoué par le même compte (une réponse perdue en route) : la même session.
    expect(await t.take(code, "NEUF")).toEqual(taken);
    // Par un autre : rien.
    expect(await t.take(code, "NEUF2")).toEqual({
      status: 200,
      body: { status: "gone" },
    });
    // L'ancienne adresse apprend que sa session est partie : elle ne s'en resservira pas.
    expect(await t.post({ reprendre: code }, "ANCIEN")).toEqual({
      status: 200,
      body: { status: "gone" },
    });
  });

  it("un code périmé ne sert plus, même rejoué ; l'ancienne adresse garde sa partie", async () => {
    const t = setup();
    const code = await t.give();
    t.time.now += MOVE_CODE_MS;
    expect(await t.take(code, "NEUF")).toEqual({
      status: 200,
      body: { status: "expired" },
    });
    expect(await t.take(code, "NEUF")).toEqual({
      status: 200,
      body: { status: "cancelled" },
    });
    expect(await t.post({ reprendre: code }, "ANCIEN")).toEqual({
      status: 200,
      body: { status: "kept" },
    });
  });

  it("une vraie partie déjà ouverte n'est jamais écrasée : le code est annulé", async () => {
    for (const token of ["JOUE", "MAIL", "NOMME"]) {
      const t = setup();
      const code = await t.give();
      expect(await t.take(code, token)).toEqual({
        status: 200,
        body: { status: "conflict" },
      });
      expect(await t.take(code, "NEUF")).toEqual({
        status: 200,
        body: { status: "cancelled" },
      });
      expect(await t.post({ reprendre: code }, "ANCIEN")).toEqual({
        status: 200,
        body: { status: "kept" },
      });
    }
  });

  it("réponse perdue, puis le compte d'arrivée joue : chacune reste où elle est", async () => {
    const t = setup();
    const code = await t.give();
    expect((await t.take(code, "NEUF")).body).toMatchObject({ status: "moved" });
    t.kept.add(ACCOUNTS.NEUF.id);
    expect(await t.take(code, "NEUF")).toEqual({ status: 200, body: { status: "conflict" } });
    expect(await t.take(code, "NEUF")).toEqual({ status: 200, body: { status: "cancelled" } });
    expect((await t.post({ reprendre: code }, "ANCIEN")).body).toEqual({ status: "kept" });
  });

  it("l'ancienne adresse a déjà oublié la partie : elle se redonne, sinon plus personne ne l'a", async () => {
    const t = setup();
    const code = await t.give();
    const first = await t.take(code, "NEUF");
    expect((await t.post({ reprendre: code }, "ANCIEN")).body).toEqual({ status: "gone" });
    t.kept.add(ACCOUNTS.NEUF.id);
    expect(await t.take(code, "NEUF")).toEqual(first);
  });

  it("le même compte des deux côtés : rien à faire", async () => {
    const t = setup();
    const code = await t.give();
    expect(await t.take(code, "ANCIEN")).toEqual({
      status: 200,
      body: { status: "same" },
    });
  });

  it("un code inconnu : rien", async () => {
    const t = setup();
    const reply = await t.take("B".repeat(43), "NEUF");
    expect(reply).toEqual({ status: 200, body: { status: "unknown" } });
  });

  it("un nouveau code annule le précédent : un seul déménagement à la fois", async () => {
    const t = setup();
    const first = await t.give();
    const second = await t.give();
    expect(await t.take(first, "NEUF")).toEqual({
      status: 200,
      body: { status: "cancelled" },
    });
    expect((await t.take(second, "NEUF")).body).toMatchObject({ status: "moved" });
  });
});

describe("/demenagement : l'appareil d'arrivée", () => {
  it("la base reçoit l'empreinte du secret de l'appareil, jamais le secret", async () => {
    const t = setup();
    const code = await t.give();
    await t.take(code, "NEUF");
    const [args] = t.db.argsOf("prendre_demenagement") as Record<string, unknown>[];
    expect(args).toMatchObject({
      p_appareil: DEVICE,
      p_joueur: "70000000-0000-4000-8000-000000000001",
      p_maintenant: NOW,
    });
    expect(JSON.stringify(args)).not.toContain(PROOF);
    expect(JSON.stringify(args)).not.toContain(code);
  });

  it("lien piégé : un code fait avec la session d'un autre ne se prend pas sans son appareil", async () => {
    const t = setup();
    // Le piégeur confie SA session, pour SON appareil, et glisse le code dans un lien.
    const otherDevice = toB64url(
      new Uint8Array(await moveCrypto.subtle.digest("SHA-256", utf8(OTHER_PROOF))),
    );
    const trap = await t.give("ANCIEN", otherDevice);
    // Le visiteur l'ouvre avec le secret de son propre appareil : aucune session, et le code
    // est annulé pour de bon (règle F-06) : plus personne ne le prend.
    expect(await t.take(trap, "NEUF")).toEqual({ status: 200, body: { status: "cancelled" } });
    expect([...t.rows.values()][0]).toMatchObject({ etat: "annule", prisPar: null, secret: "" });
    expect((await t.take(trap, "NEUF", OTHER_PROOF)).body).toEqual({ status: "cancelled" });
  });

  it("sans le secret de l'appareil : rien n'est pris, seule la fin du code est dite (F-06)", async () => {
    const t = setup();
    const taken = await t.give();
    await t.take(taken, "NEUF");
    // Pris : « parti », jamais la session.
    expect(await t.take(taken, "NEUF", OTHER_PROOF)).toEqual({
      status: 200,
      body: { status: "gone" },
    });
    // Périmé : annulé pour de bon, et dit tel.
    const late = await t.give();
    t.time.now += 6 * 60_000;
    expect((await t.take(late, "NEUF", OTHER_PROOF)).body).toEqual({ status: "expired" });
    expect((await t.take(late, "NEUF", OTHER_PROOF)).body).toEqual({ status: "cancelled" });
    expect((await t.take(late, "NEUF")).body).toEqual({ status: "cancelled" });
    // En cours : annulé sous le verrou, et l'ancienne adresse le garde ; l'appareil attendu
    // ne le prend plus (la reprise relayée est une décision de la base, comme reprendre).
    const fresh = await t.give();
    expect((await t.take(fresh, "NEUF", OTHER_PROOF)).body).toEqual({ status: "cancelled" });
    expect((await t.take(fresh, "NEUF")).body).toEqual({ status: "cancelled" });
    expect((await t.post({ reprendre: fresh }, "ANCIEN")).body).toEqual({ status: "kept" });
  });

  it("réponse perdue, puis rechargement, puis 6 minutes : la même réponse (règle B-05)", async () => {
    const t = setup();
    const code = await t.give();
    const first = await t.take(code, "NEUF");
    expect(first.body).toMatchObject({ status: "moved" });
    t.time.now += 6 * 60_000;
    expect(await t.take(code, "NEUF")).toEqual(first);
    // Un jour après, la session ne se redonne plus ; l'appareil qui l'a déjà n'a rien à faire.
    t.time.now = NOW + DAY;
    expect(await t.take(code, "NEUF")).toEqual({ status: 200, body: { status: "gone" } });
    expect(await t.take(code, "ANCIEN")).toEqual({ status: 200, body: { status: "same" } });
  });
});

describe("/demenagement : reprendre", () => {
  it("pendant le déménagement : en attente, rien ne change, et il peut encore aboutir", async () => {
    const t = setup();
    const code = await t.give();
    expect(await t.post({ reprendre: code }, "ANCIEN")).toEqual({
      status: 200,
      body: { status: "waiting" },
    });
    expect((await t.take(code, "NEUF")).body).toMatchObject({ status: "moved" });
  });

  it("repris après l'échec : plus personne ne peut le prendre", async () => {
    const t = setup();
    const code = await t.give();
    t.time.now += MOVE_CODE_MS + 1;
    expect(await t.post({ reprendre: code }, "ANCIEN")).toEqual({
      status: 200,
      body: { status: "kept" },
    });
    t.time.now = NOW;
    expect(await t.take(code, "NEUF")).toEqual({
      status: 200,
      body: { status: "cancelled" },
    });
  });

  it("le code d'un autre joueur est inconnu", async () => {
    const t = setup();
    const code = await t.give();
    expect(await t.post({ reprendre: code }, "NEUF")).toEqual({
      status: 200,
      body: { status: "unknown" },
    });
  });
});

describe("/demenagement : pannes", () => {
  it("sans le calcul de la plateforme : 500, rien en base", async () => {
    const t = setup(false);
    expect(await t.post({ donner: REFRESH, appareil: DEVICE }, "ANCIEN")).toEqual({
      status: 500,
      body: { error: "server" },
    });
    expect(t.db.argsOf("donner_demenagement")).toEqual([]);
  });

  it("une panne de la base : 500, et le journal ne dit ni le code ni la session", async () => {
    const t = setup();
    const code = await t.give();
    t.db.fail("prendre_demenagement", { message: "panne" });
    expect(await t.take(code, "NEUF")).toEqual({
      status: 500,
      body: { error: "server" },
    });
    t.db.fail("donner_demenagement", { message: "panne" });
    expect(await t.post({ donner: REFRESH, appareil: DEVICE }, "ANCIEN")).toEqual({
      status: 500,
      body: { error: "server" },
    });
    expect(t.logs).toEqual([{ message: "panne" }, { message: "panne" }]);
  });

  it("une réponse illisible de la base : 500", async () => {
    const t = setup();
    const code = await t.give();
    t.db.answer("prendre_demenagement", () => ({ etat: "autre" }));
    expect((await t.take(code, "NEUF")).status).toBe(500);
    t.db.answer("prendre_demenagement", () => ({ etat: "parti", secret: "pas-du-chiffre" }));
    expect((await t.take(code, "NEUF")).status).toBe(500);
    t.db.answer("reprendre_demenagement", () => 12);
    expect((await t.post({ reprendre: code }, "ANCIEN")).status).toBe(500);
    expect(t.logs).toHaveLength(3);
  });

  it("une session chiffrée par un autre code ne s'ouvre pas", async () => {
    const t = setup();
    const code = await t.give();
    const other = await t.give("NEUF");
    const secret = [...t.rows.values()].find(
      (row) => row.joueur === "70000000-0000-4000-8000-000000000001",
    )?.secret;
    t.db.answer("prendre_demenagement", () => ({ etat: "parti", secret }));
    expect((await t.take(code, "NEUF2")).status).toBe(500);
    expect(other).not.toBe(code);
  });
});
