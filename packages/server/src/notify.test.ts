import { createPlayer, DAY_MS } from "@o27/core";
import { BALANCE, NOTIFY } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import {
  createPusher,
  handleNotifications,
  isPushEndpoint,
  plannedNotifications,
  pushMessage,
  readNotifyRequest,
} from "./notify";
import type { PushRequest } from "./notify";
import { fromB64url, newVapidJwk, toB64url } from "./push";
import { DEVICE, platformCrypto } from "./push.fixture";

const NOW = Date.UTC(2027, 0, 4, 10);
const FCM = "https://fcm.googleapis.com/fcm/send/abc:DEF_123";
const APPLE = "https://web.push.apple.com/QGuQyavXutnMH2kYw";

const subscribe = {
  action: "subscribe",
  endpoint: FCM,
  ...DEVICE,
  kinds: ["attack", "build"],
  lang: "fr",
};

describe("les adresses d'envoi (QV-20)", () => {
  it("seuls les services d'envoi des navigateurs, en https", () => {
    expect(isPushEndpoint(FCM)).toBe(true);
    expect(isPushEndpoint(APPLE)).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/gAAA")).toBe(true);
    expect(isPushEndpoint("https://wns2-par02p.notify.windows.com/w/?token=BQYA")).toBe(true);
    expect(isPushEndpoint("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
    expect(isPushEndpoint("https://evil.example/fcm.googleapis.com/")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com.evil.example/x")).toBe(false);
    expect(isPushEndpoint("https://notfcm.googleapis.com/x")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com@evil.example/x")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com:8443/x")).toBe(false);
    expect(isPushEndpoint(`${FCM}${"a".repeat(1000)}`)).toBe(false);
  });
});

describe("POST …/notifications : la demande", () => {
  it("lire, s'abonner, se désabonner ; tout le reste est refusé", () => {
    expect(readNotifyRequest({ action: "read" })).toEqual({ action: "read", endpoint: null });
    expect(readNotifyRequest({ action: "read", endpoint: FCM })).toEqual({
      action: "read",
      endpoint: FCM,
    });
    expect(readNotifyRequest(subscribe)).toEqual(subscribe);
    // Toutes les sortes à la fois, la crise de saison comprise (RD-02).
    const all = { ...subscribe, kinds: ["attack", "shield", "build", "crisis"] };
    expect(readNotifyRequest(all)).toEqual(all);
    expect(readNotifyRequest({ action: "unsubscribe", endpoint: FCM })).toEqual({
      action: "unsubscribe",
      endpoint: FCM,
    });
    for (const bad of [
      null,
      [],
      { action: "read", endpoint: "https://evil.example/x" },
      { action: "delete", endpoint: FCM },
      { ...subscribe, kinds: [] },
      { ...subscribe, kinds: ["attack", "attack"] },
      { ...subscribe, kinds: ["attack", "coffee"] },
      { ...subscribe, kinds: ["attack", "shield", "build", "attack"] },
      { ...subscribe, kinds: ["attack", "shield", "build", "crisis", "crisis"] },
      { ...subscribe, lang: "de" },
      { ...subscribe, p256dh: "AAAA" },
      { ...subscribe, auth: "AAAA" },
      { ...subscribe, endpoint: "http://fcm.googleapis.com/x" },
      // Un champ de plus, même anodin, et la demande est refusée.
      { action: "read", autre: 1 },
      { action: "unsubscribe", endpoint: FCM, kinds: ["build"] },
      { ...subscribe, extra: true },
    ]) {
      expect(readNotifyRequest(bad)).toBeNull();
    }
  });
});

function notifyDeps() {
  const db = createFakeDb();
  const logs: unknown[] = [];
  return { db, logs, deps: { db, clock: () => NOW, log: (e: unknown) => logs.push(e) } };
}

describe("POST …/notifications : la réponse", () => {
  it("lire : la clé publique, fabriquée et gardée la première fois, et les sortes de l'appareil", async () => {
    const { db, deps } = notifyDeps();
    let kept: string | null = null;
    db.answer("lire_cle_push", () => kept);
    db.answer("poser_cle_push", (a) => {
      kept = String(a.p_cle);
      return kept;
    });
    db.answer("lire_abonnement", () => ["build"]);
    const first = await handleNotifications({ ...deps, push: platformCrypto }, "joueur-1", {
      action: "read",
      endpoint: FCM,
    });
    expect(first.status).toBe(200);
    const body = JSON.parse(first.body ?? "") as { publicKey: string; kinds: string[] };
    expect(body.publicKey).toMatch(/^[\w-]{87}$/);
    expect(body.kinds).toEqual(["build"]);
    expect(db.argsOf("lire_abonnement")).toEqual([{ p_joueur: "joueur-1", p_adresse: FCM }]);
    // La deuxième fois, la clé gardée est relue : la même, sans en fabriquer d'autre.
    const second = await handleNotifications({ ...deps, push: platformCrypto }, "joueur-1", {
      action: "read",
    });
    expect((JSON.parse(second.body ?? "") as { publicKey: string }).publicKey).toBe(body.publicKey);
    expect(db.argsOf("poser_cle_push")).toHaveLength(1);
    expect(db.argsOf("lire_abonnement")).toHaveLength(1);
  });

  it("deux serveurs fabriquent une clé en même temps : chacun reçoit celle que la base a gardée", async () => {
    const { db, deps } = notifyDeps();
    const stored = await newVapidJwk(platformCrypto);
    db.answer("lire_cle_push", () => null);
    db.answer("poser_cle_push", () => stored);
    const reply = await handleNotifications({ ...deps, push: platformCrypto }, "joueur-1", {
      action: "read",
    });
    const { x, y } = JSON.parse(stored) as { x: string; y: string };
    expect(reply.status).toBe(200);
    // La clé publique rendue est celle de la paire gardée (0x04, x, y), pas celle fabriquée ici.
    expect((JSON.parse(reply.body ?? "") as { publicKey: string }).publicKey).toBe(
      toB64url(Uint8Array.from([4, ...(fromB64url(x) ?? []), ...(fromB64url(y) ?? [])])),
    );
  });

  it("s'abonner et se désabonner : le joueur, l'appareil, ses sortes, le jour, le plafond", async () => {
    const { db, deps } = notifyDeps();
    db.answer("ecrire_abonnement", () => null);
    db.answer("retirer_abonnement", () => null);
    expect((await handleNotifications(deps, "joueur-1", subscribe)).status).toBe(200);
    expect(db.argsOf("ecrire_abonnement")).toEqual([
      {
        p_joueur: "joueur-1",
        p_adresse: FCM,
        p_cle: DEVICE.p256dh,
        p_secret: DEVICE.auth,
        p_sortes: ["attack", "build"],
        p_langue: "fr",
        p_maintenant: NOW,
        p_jour: "2027-01-04",
        p_max: NOTIFY.devicesMax,
      },
    ]);
    const off = await handleNotifications(deps, "joueur-1", {
      action: "unsubscribe",
      endpoint: FCM,
    });
    expect(off.status).toBe(200);
    expect(db.argsOf("retirer_abonnement")).toEqual([
      { p_joueur: "joueur-1", p_adresse: FCM, p_jour: "2027-01-04" },
    ]);
  });

  it("une demande mal formée : 400 sans toucher à la base ; une panne : 500 et le journal", async () => {
    const { db, logs, deps } = notifyDeps();
    const bad = await handleNotifications(deps, "joueur-1", { action: "subscribe" });
    expect(bad.status).toBe(400);
    expect(JSON.parse(bad.body ?? "")).toEqual({ status: "invalid" });
    expect(db.calls).toEqual([]);
    db.fail("ecrire_abonnement", { message: "panne" });
    const broken = await handleNotifications(deps, "joueur-1", subscribe);
    expect(broken.status).toBe(500);
    expect(logs).toHaveLength(1);
  });

  it("sans le calcul de la plateforme, lire répond sans clé", async () => {
    const { deps } = notifyDeps();
    const reply = await handleNotifications(deps, "joueur-1", { action: "read" });
    expect(JSON.parse(reply.body ?? "")).toEqual({ status: "done", publicKey: null, kinds: [] });
  });
});

describe("après une visite ou un ordre", () => {
  it("les instants du moteur, l'heure de la partie, et si c'est une visite", () => {
    const start = Date.UTC(2027, 0, 1);
    const state = {
      ...createPlayer(7, start, start + DAY_MS, { worldSeed: 27, slot: 3 }),
      tier: 1,
      construction: {
        organelle: "vacuole" as const,
        toLevel: 2,
        endsAt: start + DAY_MS + 60_000,
        durationMs: DAY_MS + 60_000,
        helped: false,
      },
    };
    expect(plannedNotifications("joueur-1", state, true)).toEqual({
      p_joueur: "joueur-1",
      p_moments: [{ kind: "build", at: start + DAY_MS + 60_000 }],
      p_maintenant: state.now,
      p_visite: true,
      p_jour: "2027-01-02",
      p_fenetre_ms: NOTIFY.visitWindowMinutes * 60_000,
    });
  });

  it("le joueur absent est prévenu des attaques suivantes, dans la limite de la base", () => {
    const start = Date.UTC(2027, 0, 1);
    const now = start + DAY_MS;
    const state = {
      ...createPlayer(7, start, now, { worldSeed: 27, slot: 3 }),
      tier: 5,
      construction: null,
      shieldUntil: 0,
      nightStart: null,
      nextRaidAt: now + 2 * 3_600_000,
    };
    const moments = plannedNotifications("joueur-1", state, false).p_moments as {
      kind: string;
      at: number;
    }[];
    const attacks = moments.filter((moment) => moment.kind === "attack");
    // `prevoir_notifications` refuse plus de 3 attaques et plus de 6 instants.
    expect(NOTIFY.attacksAhead).toBeLessThanOrEqual(3);
    expect(attacks).toHaveLength(NOTIFY.attacksAhead);
    expect(moments.length).toBeLessThanOrEqual(6);
    expect(attacks.every((attack) => attack.at > now)).toBe(true);
  });
});

describe("la crise de saison (RD-02)", () => {
  it("prévue à son début pour le joueur qui l'a débloquée, avec tout le reste dans la limite de la base", () => {
    const start = Date.UTC(2027, 0, 1);
    const now = start + 17 * DAY_MS;
    const crisisAt = start + (BALANCE.crisis.day - 1) * DAY_MS;
    const state = {
      ...createPlayer(7, start, now, { worldSeed: 27, slot: 3 }),
      tier: BALANCE.crisis.tier,
      construction: {
        organelle: "vacuole" as const,
        toLevel: 2,
        endsAt: now + 60_000,
        durationMs: 60_000,
        helped: false,
      },
      shieldUntil: now + 5 * 3_600_000,
      nightStart: null,
      nextRaidAt: now + 2 * 3_600_000,
    };
    const moments = plannedNotifications("joueur-1", state, false).p_moments as {
      kind: string;
      at: number;
    }[];
    expect(moments).toContainEqual({ kind: "crisis", at: crisisAt });
    expect(moments.filter((moment) => moment.kind === "crisis")).toHaveLength(1);
    // Au plus 3 attaques, un bouclier, un chantier, une crise : ce que la base accepte.
    expect(moments.length).toBeLessThanOrEqual(6);
    // Un palier plus bas : la crise n'est pas prévue.
    const early = plannedNotifications(
      "joueur-1",
      { ...state, tier: BALANCE.crisis.tier - 1 },
      false,
    ).p_moments as { kind: string }[];
    expect(early.some((moment) => moment.kind === "crisis")).toBe(false);
  });

  it("s'abonner à la crise la transmet à la base", async () => {
    const { db, deps } = notifyDeps();
    db.answer("ecrire_abonnement", () => null);
    const reply = await handleNotifications(deps, "joueur-1", { ...subscribe, kinds: ["crisis"] });
    expect(reply.status).toBe(200);
    expect(db.argsOf("ecrire_abonnement")[0]).toMatchObject({ p_sortes: ["crisis"] });
  });

  it("son message ne dit que la sorte, sans chiffre de la partie", () => {
    for (const lang of ["fr", "en"] as const) {
      const message = JSON.parse(pushMessage("crisis", lang)) as Record<string, string>;
      expect(message.kind).toBe("crisis");
      expect(message.title?.length).toBeGreaterThan(0);
      expect(`${message.title ?? ""} ${message.body ?? ""}`).not.toMatch(/[0-9{]/);
    }
  });
});

/** La clé de la tâche, telle que la base la tire : 64 signes hexadécimaux. */
const TASK = "0123456789abcdef".repeat(4);

describe("la fonction pousser", () => {
  /** Un lot dû, tel que `prendre_notifications` le rend. */
  const batchOf = (envois: readonly unknown[], prises = envois.length) => ({ envois, prises });

  function pusher(statuses: Readonly<Record<string, number>>, clock: () => number = () => NOW) {
    const db = createFakeDb();
    const logs: unknown[] = [];
    const sent: PushRequest[] = [];
    db.answer("verifier_cle_pousser", (a) => (a.p_cle === TASK ? "ok" : "cle"));
    db.answer("noter_envois", () => null);
    let kept: string | null = null;
    db.answer("lire_cle_push", () => kept);
    db.answer("poser_cle_push", (a) => {
      kept = String(a.p_cle);
      return kept;
    });
    const push = createPusher({
      db,
      clock,
      log: (e) => logs.push(e),
      crypto: platformCrypto,
      send: (request) => {
        sent.push(request);
        const status = statuses[request.endpoint];
        // Comme sous Deno : une panne du réseau dit l'adresse complète de l'appareil.
        return status === undefined
          ? Promise.reject(new Error(`error sending request for url (${request.endpoint})`))
          : Promise.resolve(status);
      },
    });
    return { db, logs, sent, push };
  }

  const due = (endpoint: string, kind: string, lang = "fr") => ({
    endpoint,
    ...DEVICE,
    lang,
    kind,
  });

  it("refuse sans la clé de la tâche planifiée, et tout autre verbe que POST", async () => {
    const t = pusher({});
    expect((await t.push({ method: "POST", key: null })).status).toBe(401);
    expect((await t.push({ method: "GET", key: TASK })).status).toBe(405);
    // Une clé mal formée est refusée sans toucher à la base.
    expect((await t.push({ method: "POST", key: "une-autre" })).status).toBe(401);
    expect((await t.push({ method: "POST", key: `${TASK}0` })).status).toBe(401);
    expect(t.db.argsOf("verifier_cle_pousser")).toEqual([]);
    // Bien formée mais fausse : la base compte l'appel, puis refuse.
    expect((await t.push({ method: "POST", key: "f".repeat(64) })).status).toBe(401);
    expect(t.db.argsOf("verifier_cle_pousser")).toEqual([
      {
        p_cle: "f".repeat(64),
        p_max: NOTIFY.pushCallsMax,
        p_fenetre_ms: 60_000,
        p_maintenant: NOW,
      },
    ]);
    expect(t.db.argsOf("prendre_notifications")).toEqual([]);
  });

  it("des inconnus qui insistent ne prennent jamais la place de la tâche (règle B-08)", async () => {
    const t = pusher({});
    // Comme la base : une ligne par appelant reconnu, la tâche ou les inconnus.
    const calls = { ok: 0, cle: 0 };
    t.db.answer("verifier_cle_pousser", (a) => {
      const who = a.p_cle === TASK ? "ok" : "cle";
      calls[who] += 1;
      return calls[who] > NOTIFY.pushCallsMax ? "trop" : who;
    });
    t.db.answer("prendre_notifications", () => batchOf([]));
    for (let i = 0; i < NOTIFY.pushCallsMax * 3; i += 1) {
      const reply = await t.push({ method: "POST", key: "f".repeat(64) });
      expect([401, 429]).toContain(reply.status);
    }
    expect((await t.push({ method: "POST", key: TASK })).status).toBe(200);
  });

  it("au-delà de la limite d'appels : 429, rien n'est pris (règle B-08)", async () => {
    const t = pusher({});
    t.db.answer("verifier_cle_pousser", () => "trop");
    expect((await t.push({ method: "POST", key: TASK })).status).toBe(429);
    expect(t.db.argsOf("prendre_notifications")).toEqual([]);
  });

  it("envoie le lot, chiffré et signé ; compte ce qui est parti ; retire ce qui est perdu", async () => {
    const lost = "https://fcm.googleapis.com/fcm/send/perdu";
    const refused = "https://fcm.googleapis.com/fcm/send/refuse";
    const timeout = "https://fcm.googleapis.com/fcm/send/lent-appareil-secret";
    const t = pusher({ [FCM]: 201, [APPLE]: 201, [lost]: 410, [refused]: 500 });
    t.db.answer("prendre_notifications", () =>
      batchOf([
        due(FCM, "attack"),
        due(APPLE, "build", "en"),
        due(lost, "build"),
        due(refused, "shield"),
        due(timeout, "shield"),
        // Une adresse qui n'est pas celle d'un service d'envoi n'est jamais appelée.
        due("https://evil.example/x", "build"),
      ]),
    );
    const reply = await t.push({ method: "POST", key: TASK });
    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body ?? "")).toEqual({ status: "done", sent: 2, lost: 2, rounds: 1 });
    expect(t.db.argsOf("prendre_notifications")).toEqual([
      {
        p_maintenant: NOW,
        p_limite: NOTIFY.batch,
        p_retard_ms: NOTIFY.lateMinutes * 60_000,
        p_jour: "2027-01-04",
      },
    ]);
    // Les envois partent ensemble : leur ordre d'arrivée ne compte pas.
    expect(t.sent.map((s) => s.endpoint).sort()).toEqual(
      [FCM, APPLE, lost, refused, timeout].sort(),
    );
    const to = (endpoint: string) => t.sent.find((s) => s.endpoint === endpoint);
    const attack = to(FCM);
    expect(attack?.headers).toMatchObject({
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(NOTIFY.ttlSeconds),
      Urgency: "high",
    });
    expect(attack?.timeoutMs).toBe(NOTIFY.sendTimeoutMs);
    expect(attack?.headers.Authorization).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/);
    expect(to(APPLE)?.headers.Urgency).toBe("normal");
    // Le corps est chiffré : le texte du message n'y est pas lisible.
    expect(String.fromCharCode(...(attack?.body ?? []))).not.toContain("attaque");
    expect(t.db.argsOf("noter_envois")).toEqual([
      {
        p_jour: "2027-01-04",
        p_envois: { attack: 1, build: 1 },
        p_perdues: [lost, "https://evil.example/x"],
        p_garder_jours: NOTIFY.statsKeepDays,
        p_maintenant: NOW,
        p_inactif_ms: NOTIFY.idleDays * DAY_MS,
      },
    ]);
    // Le refus et la panne vont au journal, avec le service, jamais l'adresse (règle B-16).
    expect(t.logs).toHaveLength(2);
    const journal = t.logs.map(String).join(" ");
    expect(journal).toContain("https://fcm.googleapis.com");
    expect(journal).not.toContain("/fcm/send/");
    // Un seul jeton signé par service d'envoi.
    expect(t.db.argsOf("poser_cle_push")).toHaveLength(1);
  });

  it("un lot plein en appelle un autre, jusqu'au plafond de lots ; la clé n'est lue qu'une fois", async () => {
    const t = pusher({ [FCM]: 201 });
    t.db.answer("prendre_notifications", () => batchOf([due(FCM, "build")], NOTIFY.batch));
    const reply = await t.push({ method: "POST", key: TASK });
    expect(JSON.parse(reply.body ?? "")).toMatchObject({
      sent: NOTIFY.rounds,
      rounds: NOTIFY.rounds,
    });
    expect(t.db.argsOf("prendre_notifications")).toHaveLength(NOTIFY.rounds);
    expect(t.db.argsOf("noter_envois")).toHaveLength(NOTIFY.rounds);
    expect(t.db.argsOf("lire_cle_push")).toHaveLength(1);
  });

  it("un lot qui n'est pas plein arrête le passage ; le temps aussi", async () => {
    const t = pusher({});
    t.db.answer("prendre_notifications", () => batchOf([], NOTIFY.batch - 1));
    expect(JSON.parse((await t.push({ method: "POST", key: TASK })).body ?? "")).toMatchObject({
      rounds: 1,
    });
    let now = NOW;
    const slow = pusher({}, () => {
      now += NOTIFY.roundsBudgetMs / 2;
      return now;
    });
    slow.db.answer("prendre_notifications", () => batchOf([], NOTIFY.batch));
    const reply = await slow.push({ method: "POST", key: TASK });
    expect((JSON.parse(reply.body ?? "") as { rounds: number }).rounds).toBeLessThan(NOTIFY.rounds);
  });

  it("rien de dû : ni clé lue, ni envoi ; les purges passent quand même", async () => {
    const t = pusher({});
    t.db.answer("prendre_notifications", () => batchOf([]));
    const reply = await t.push({ method: "POST", key: TASK });
    expect(JSON.parse(reply.body ?? "")).toEqual({ status: "done", sent: 0, lost: 0, rounds: 1 });
    expect(t.db.argsOf("lire_cle_push")).toEqual([]);
    expect(t.db.argsOf("noter_envois")).toHaveLength(1);
  });

  it("une réponse illisible de la base : 500 et le journal, rien n'est envoyé", async () => {
    for (const answer of [[{ endpoint: 3 }], batchOf([{ endpoint: 3 }]), { envois: [] }]) {
      const t = pusher({});
      t.db.answer("prendre_notifications", () => answer);
      const reply = await t.push({ method: "POST", key: TASK });
      expect(reply.status).toBe(500);
      expect(t.sent).toEqual([]);
      expect(t.logs).toHaveLength(1);
    }
  });

  it("le message ne dit que la sorte, dans la langue de l'appareil, délai rempli depuis NOTIFY", () => {
    expect(JSON.parse(pushMessage("attack", "fr"))).toEqual({
      kind: "attack",
      title: "Une attaque arrive",
      body: "Un rival vient vers votre cellule. Ouvrez le jeu pour vous préparer.",
    });
    expect((JSON.parse(pushMessage("build", "en")) as { title: string }).title).toBe(
      "Building done",
    );
    const shield = JSON.parse(pushMessage("shield", "fr")) as { body: string };
    expect(shield.body).toContain(`${String(NOTIFY.shieldLeadMinutes)} min`);
    expect(shield.body).not.toContain("{");
  });
});
