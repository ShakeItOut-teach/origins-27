import { createPlayer, isPassageCode, shownName } from "@o27/core";
import { RATE_LIMITS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { PASSAGE_MS } from "./passage";
import { ACCOUNTS, NOW, printOf, setup } from "./passage.fixture";
import type { Who } from "./passage.fixture";
import { DEVICE } from "./push.fixture";

const KEYS = { cle: DEVICE.p256dh, sel: DEVICE.auth };
const APP = "Secret-de-l-application_0123456789abcdefghi";
const RECEIPT = "Recu-du-navigateur_0123456789abcdefghijklmn";
const START = NOW - 5 * 86_400_000;

type Table = ReturnType<typeof setup>;

async function open(t: Table, secret = APP, who: Who = "APPLI"): Promise<string> {
  const reply = await t.post("passage", who, { ouvrir: await printOf(secret), ...KEYS });
  expect(reply.body).toMatchObject({ status: "open", left: PASSAGE_MS });
  return String(reply.body.code);
}

const give = async (t: Table, code: string, receipt = RECEIPT, who: Who = "NAVIGATEUR") =>
  t.post("passage-code", who, {
    donner: code,
    jeton: "rafraichir_1",
    recu: await printOf(receipt),
  });

const wait = (t: Table, choisi = false, secret = APP, who: Who = "APPLI") =>
  t.post("passage", who, { attendre: secret, choisi });

const close = (t: Table, secret = APP, who: Who = "APPLI") =>
  t.post("passage", who, { fermer: secret });

const back = (t: Table, annuler: boolean, receipt = RECEIPT) =>
  t.post("passage", "NAVIGATEUR", { reprendre: receipt, annuler });

describe("le passage d'une partie vers l'application (ADR 0237)", () => {
  it("l'application montre un code, le navigateur le tape, la partie part", async () => {
    const t = setup();
    const code = await open(t);
    expect(isPassageCode(code)).toBe(true);
    expect((await wait(t)).body).toEqual({ status: "waiting", code, left: PASSAGE_MS });
    t.time.now += 130_000;
    const seen = await t.post("passage-code", "NAVIGATEUR", { voir: code });
    expect(seen.body).toEqual({ status: "open", minutes: 2 });
    expect((await give(t, code)).body).toEqual({ status: "ready", left: PASSAGE_MS });
    expect((await back(t, false)).body).toEqual({ status: "waiting" });
    const moved = await wait(t);
    expect(moved.body).toMatchObject({ status: "moved", empty: true, other: false });
    expect((await back(t, true)).body).toEqual({ status: "gone" });
  });

  it("la base ne garde ni le jeton, ni les secrets, et aucun n'entre au journal", async () => {
    const t = setup();
    const code = await open(t);
    await give(t, code);
    await wait(t);
    await back(t, false);
    const kept = JSON.stringify([t.rows, t.db.calls.filter((call) => call.kind === "rpc"), t.logs]);
    for (const secret of ["rafraichir_1", APP, RECEIPT]) expect(kept).not.toContain(secret);
  });

  it("une réponse perdue se redemande : même code, même départ, même session", async () => {
    const t = setup();
    const code = await open(t);
    expect(await open(t)).toBe(code);
    await give(t, code);
    expect((await give(t, code)).body.status).toBe("ready");
    const first = await wait(t);
    t.time.now += 40 * 86_400_000;
    expect((await wait(t)).body).toEqual(first.body);
    expect((await t.post("passage", "AUTRE", { finir: APP })).body).toEqual({ status: "done" });
    expect((await wait(t)).body).toEqual({ status: "unknown" });
  });

  it("un don renvoyé rend le temps qui reste, puis dit que la partie est arrivée", async () => {
    const t = setup();
    const code = await open(t);
    await give(t, code);
    t.time.now += 12 * 60_000;
    expect((await give(t, code)).body).toEqual({ status: "ready", left: 3 * 60_000 });
    await wait(t);
    expect((await give(t, code)).body).toEqual({ status: "gone" });
  });

  it("un don renvoyé après son délai ne l'a pas prolongé", async () => {
    const t = setup();
    const code = await open(t);
    await give(t, code);
    t.time.now += PASSAGE_MS;
    expect((await give(t, code)).body).toEqual({ status: "expired" });
  });

  it("deux ordres en même temps : la partie est prise ou reprise, jamais les deux", async () => {
    for (const first of ["wait", "back"] as const) {
      const t = setup();
      const code = await open(t);
      await give(t, code);
      const said = { wait: "", back: "" };
      const run = async (order: keyof typeof said) => {
        const reply = await (order === "wait" ? wait(t) : back(t, true));
        said[order] = String(reply.body.status);
      };
      await Promise.all([run(first), run(first === "wait" ? "back" : "wait")]);
      expect(["moved gone", "expired kept"]).toContain(`${said.wait} ${said.back}`);
    }
  });

  it("l'application a déjà joué : elle choisit, et rien ne part avant", async () => {
    const t = setup();
    t.played.add(ACCOUNTS.APPLI.id);
    const code = await open(t);
    await give(t, code);
    const asked = await wait(t);
    expect(asked.body).toEqual({
      status: "choice",
      coming: { name: shownName(createPlayer(3, START, START)), level: 1, since: START },
      here: { name: shownName(createPlayer(4, START, START)), level: 1, since: START + 5 },
    });
    expect((await back(t, false)).body.status).toBe("waiting");
    expect((await wait(t, true)).body).toMatchObject({ status: "moved", empty: false });
    expect(t.db.calls.some((call) => call.name === "deleteUser")).toBe(false);
  });

  it("le choix montre le nom choisi, même sans partie en base", async () => {
    const t = setup();
    const [app, browser] = [ACCOUNTS.APPLI.id, ACCOUNTS.NAVIGATEUR.id];
    t.played.add(app);
    t.names.set(app, "Ada").set(browser, "Grace");
    t.lost.add(app);
    await give(t, await open(t));
    expect((await wait(t)).body).toEqual({
      status: "choice",
      coming: { name: "Grace", level: 1, since: START },
      here: { name: "Ada", level: null, since: START + 5 },
    });
  });

  it("un code faux, périmé, ou le sien : rien ne part", async () => {
    const t = setup();
    const code = await open(t);
    const look = (voir: string, who: Who = "NAVIGATEUR") =>
      t.post("passage-code", who, { voir }).then(({ body }) => body.status);
    expect(await look("12345678")).toBe("wrong");
    expect(await look("00000000")).toBe("wrong");
    expect(await look(code, "APPLI")).toBe("same");
    t.time.now += PASSAGE_MS;
    expect(await look(code)).toBe("expired");
    expect((await give(t, code)).body).toEqual({ status: "expired" });
    expect((await wait(t)).body).toEqual({ status: "expired" });
  });

  it("jamais arrivée au bout du délai, la partie revient au navigateur", async () => {
    const t = setup();
    const code = await open(t);
    await give(t, code);
    t.time.now += PASSAGE_MS;
    expect((await back(t, false)).body).toEqual({ status: "kept" });
    expect((await wait(t)).body).toEqual({ status: "expired" });
  });

  it("un nouveau code rend au navigateur la partie donnée au précédent", async () => {
    const t = setup();
    await give(t, await open(t));
    await open(t, RECEIPT.replace("Recu", "Neuf"));
    expect((await back(t, false)).body).toEqual({ status: "kept" });
    expect((await wait(t)).body).toEqual({ status: "expired" });
  });

  it("gardée avant que l'envoi n'arrive : l'envoi en retard ne la donne plus", async () => {
    const t = setup();
    const code = await open(t);
    expect((await back(t, true)).body).toEqual({ status: "unknown" });
    expect((await give(t, code)).body).toEqual({ status: "expired" });
    const seen = await t.post("passage-code", "NAVIGATEUR", { voir: code });
    expect(seen.body.status).toBe("open");
  });

  it("fermer avant l'arrivée : le code ne sert plus, la partie donnée revient", async () => {
    const t = setup();
    const code = await open(t);
    expect((await close(t)).body).toEqual({ status: "expired" });
    expect((await give(t, code)).body).toEqual({ status: "expired" });
    const next = "Autre-secret-de-l-application_0123456789abc";
    await give(t, await open(t, next));
    expect((await close(t, next)).body).toEqual({ status: "expired" });
    expect((await wait(t, true, next)).body).toEqual({ status: "expired" });
    expect((await back(t, false)).body).toEqual({ status: "kept" });
    expect((await close(t, RECEIPT)).body).toEqual({ status: "unknown" });
  });

  it("fermer après l'arrivée rend la partie, même si le compte a changé", async () => {
    const t = setup();
    await give(t, await open(t));
    const moved = await wait(t);
    expect((await close(t)).body).toEqual(moved.body);
    t.played.add(ACCOUNTS.AUTRE.id);
    const { sealed } = moved.body;
    expect((await close(t, APP, "AUTRE")).body).toEqual({
      ...{ status: "moved", sealed, empty: false, other: true },
    });
  });

  it("le secret d'une autre application, ou un autre compte, n'obtient rien", async () => {
    const t = setup();
    await give(t, await open(t));
    expect((await wait(t, false, RECEIPT)).body).toEqual({ status: "unknown" });
    expect((await wait(t, false, APP, "AUTRE")).body).toEqual({ status: "unknown" });
  });

  it("un code déjà montré ailleurs est retiré au sort, cinq fois au plus", async () => {
    const t = setup();
    t.db.answer("ouvrir_passage", () => ({ etat: "pris" }));
    const reply = await t.post("passage", "APPLI", { ouvrir: await printOf(APP), ...KEYS });
    expect(reply.status).toBe(500);
    expect(t.db.argsOf("ouvrir_passage")).toHaveLength(5);
  });
});

describe("ce que la porte refuse (B-02, B-08, B-15)", () => {
  it("un corps mal formé : 400, sans toucher aux passages", async () => {
    const t = setup();
    const print = await printOf(APP);
    const bad: readonly (readonly ["passage" | "passage-code", unknown])[] = [
      ["passage", null],
      ["passage", { ouvrir: print, ...KEYS, code: "12345678" }],
      ["passage", { ouvrir: APP, ...KEYS }],
      ["passage", { attendre: APP }],
      ["passage", { attendre: APP, choisi: "oui" }],
      ["passage", { fermer: print }],
      ["passage", { reprendre: RECEIPT, code: "47291836", annuler: true }],
      ["passage-code", { voir: 47291836 }],
      ["passage-code", { donner: "47291836", jeton: "a b", recu: print }],
      ["passage-code", { attendre: APP, choisi: true }],
    ];
    for (const [path, body] of bad)
      expect(await t.post(path, "APPLI", body)).toEqual({
        status: 400,
        body: { status: "invalid" },
      });
    expect(t.db.calls.some((call) => call.name.endsWith("_passage"))).toBe(false);
  });

  it("une panne, une réponse illisible ou un serveur sans calcul : 500", async () => {
    const t = setup();
    await open(t);
    t.db.fail("attendre_passage", { message: "base" });
    expect((await wait(t)).status).toBe(500);
    t.db.answer("attendre_passage", () => ({ etat: "autre" }));
    expect((await wait(t)).status).toBe(500);
    expect((await wait(setup({ withCrypto: false }))).status).toBe(500);
  });

  it("le code se tape vingt fois en dix minutes, pas plus", async () => {
    const t = setup();
    const { max, windowSeconds } = RATE_LIMITS["passage-code"];
    expect([max, windowSeconds]).toEqual([20, 600]);
    const tries = Array.from({ length: max + 1 }, () => ({ voir: "00000000" }));
    const replies = [];
    for (const body of tries) replies.push(await t.post("passage-code", "NAVIGATEUR", body));
    expect(replies.map(({ status }) => status).lastIndexOf(200)).toBe(max - 1);
    expect(replies.at(-1)?.status).toBe(429);
  });
});
