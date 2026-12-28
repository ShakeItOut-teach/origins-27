import { describe, expect, it } from "vitest";
import { KEPT_KEY } from "./keptGames";
import { writeArrival } from "./newAddress";
import { cancelGiving, resumeGiving } from "./passageGive";
import { PASSAGE_KEY, readPassage, savePassage } from "./passageRecord";
import { SESSION_KEY, depsOf, device, openGate, slipIn } from "./passageServer.fixture";
import type { Device, Page, PassageServer } from "./passageServer.fixture";
import {
  codeOn,
  hasToken,
  player,
  playerOf,
  showCode,
  table,
  typeCode,
  until,
  withOther,
} from "./passageTable.fixture";

async function lookAt(server: PassageServer, at: Device, code: string): Promise<Page> {
  savePassage(at.storage, { step: "type" });
  const page = openGate(server, at);
  await page.rest();
  await until(page, (desk) => {
    desk.look(code);
  });
  return page;
}

const give = (page: Page, code: string) =>
  until(page, (desk) => {
    desk.give(code);
  });
const retry = (page: Page) =>
  until(page, (desk) => {
    desk.retry();
  });
const gifts = (server: PassageServer) =>
  server.sentTo("/passage-code").filter(({ body }) => hasToken(body, "recu"));

describe("donner sa partie quand le réseau casse (ADR 0237)", () => {
  it.each([500, "lost"] as const)(
    "coupé pendant l'envoi (%s), « Réessayer » renvoie le même don, sans compte neuf",
    async (cut) => {
      const { server, browser, app } = table({ harvests: 0 });
      const here = await showCode(server, app);
      const code = codeOn(here);
      const there = await lookAt(server, browser, code);
      server.breakOnce("passage-code", 1, cut);
      expect(await give(there, code)).toBe("failed");
      expect(await retry(there)).toBe("ready");
      expect(browser.storage.getItem(SESSION_KEY)).toBe("");
      expect(server.sentTo("signup")).toHaveLength(0);
      expect(new Set(gifts(server).map(({ body }) => (body as { recu: string }).recu)).size).toBe(
        1,
      );
      void here.desk?.poll();
      await expect.poll(() => here.desk?.view().kind).toBe("done");
      expect(player(server, app)).toBe("NAVIGATEUR");
    },
  );

  it("un appareil resté plein apprend quand même que la partie est arrivée", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const here = await showCode(server, app);
    const there = await lookAt(server, browser, codeOn(here));
    server.watchers.push((path) => {
      if (path.endsWith("/passage-code")) browser.storage.fill();
      return null;
    });
    await give(there, codeOn(here));
    expect(there.desk?.view()).toEqual({ kind: "failed", closes: false, full: true });
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(await retry(there)).toBe("gone");
  });

  it("deux onglets sur la même confirmation reprennent le même don", async () => {
    const { server, browser, app } = table();
    const code = codeOn(await showCode(server, app));
    const one = await lookAt(server, browser, code);
    const two = await lookAt(server, browser, code);
    expect(await give(one, code)).toBe("ready");
    expect(await give(two, code)).toBe("ready");
    expect(gifts(server)).toHaveLength(1);
    expect(server.sentTo("signup")).toHaveLength(1);
  });

  it("trop de demandes au moment de donner : la partie revient, et l'écran le dit", async () => {
    const { server, browser, app } = table();
    const code = codeOn(await showCode(server, app));
    const there = await lookAt(server, browser, code);
    server.cuts.set("/passage-code", 429);
    await give(there, code);
    expect(there.desk?.view()).toEqual({ kind: "type", code, refusal: "tooMany" });
    expect(player(server, browser)).toBe("NAVIGATEUR");
    expect(readPassage(browser.storage)).toBeNull();
    server.cuts.clear();
    await until(there, (desk) => {
      desk.look(code);
    });
    expect(await give(there, code)).toBe("ready");
  });

  it("trop de demandes sur l'écran « prête » : le don attend, il ne s'annule pas", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const here = await showCode(server, app);
    const there = await typeCode(server, browser, codeOn(here));
    expect(await there.rest()).toBe("ready");
    let isRefused = false;
    server.watchers.push((path) => {
      if (isRefused || !path.endsWith("/passage")) return null;
      isRefused = true;
      return 429;
    });
    await expect(resumeGiving(depsOf(server, browser))).rejects.toThrow();
    expect(readPassage(browser.storage)?.step).toBe("give");
    expect(server.rows[0]?.state).toBe("ready");
    expect(server.calls.some(({ body }) => hasToken(body, '"annuler":true'))).toBe(false);
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
  });
});

describe("la partie ouverte change entre la confirmation et l'envoi", () => {
  it("l'écran le dit, et redemande l'accord pour celle d'ici maintenant", async () => {
    const { server, browser, app, openOther } = withOther();
    const code = codeOn(await showCode(server, app));
    const there = await lookAt(server, browser, code);
    openOther(browser);
    await give(there, code);
    expect(there.desk?.view()).toEqual({ kind: "type", code, refusal: "changed" });
    expect(player(server, browser)).toBe("AUTRE");
    expect(gifts(server)).toHaveLength(0);
    expect(
      await until(there, (desk) => {
        desk.look(code);
      }),
    ).toBe("confirm");
    expect(await give(there, code)).toBe("ready");
    expect(hasToken(readPassage(browser.storage), "give")).toBe(true);
    expect(server.rows[0]?.de?.id).toBe("AUTRE");
  });

  it("ouverte pendant le renouvellement : même réponse", async () => {
    const { server, browser, app, openOther } = withOther();
    const code = codeOn(await showCode(server, app));
    const slipped = slipIn(server, "refresh_token", () => {
      openOther(browser);
    });
    const there = await lookAt(slipped, browser, code);
    await give(there, code);
    expect(there.desk?.view()).toEqual({ kind: "type", code, refusal: "changed" });
    expect(playerOf(browser)).toBe("AUTRE");
    expect(gifts(server)).toHaveLength(0);
  });

  it("plus aucune partie ici : le jeu s'ouvre, sans compte créé par le passage", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const code = codeOn(await showCode(server, app));
    const there = await lookAt(server, browser, code);
    browser.storage.setItem(SESSION_KEY, "");
    expect(await give(there, code)).toBe("play");
    expect(server.sentTo("signup")).toHaveLength(0);
    expect(readPassage(browser.storage)).toBeNull();
    expect(browser.storage.getItem(KEPT_KEY)).toBeNull();
  });

  it("plus aucune partie ici, mais un code demandé ailleurs : la clé de ce code reste", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const code = codeOn(await showCode(server, app));
    const there = await lookAt(server, browser, code);
    browser.storage.setItem(SESSION_KEY, "");
    const wait = app.storage.getItem(PASSAGE_KEY) ?? "";
    browser.storage.setItem(PASSAGE_KEY, wait);
    expect(await give(there, code)).toBe("play");
    expect(browser.storage.getItem(PASSAGE_KEY)).toBe(wait);
  });
});

describe("une arrivée de l'ancienne adresse attend sa réponse", () => {
  const waiting = { device: "S".repeat(43), from: "origins-27.pages.dev" };

  it("une arrivée attend sa réponse : rien n'est donné", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const code = codeOn(await showCode(server, app));
    const there = await lookAt(server, browser, code);
    writeArrival(browser.storage, { ...waiting, code: "C".repeat(43) });
    await give(there, code);
    expect(there.desk?.view()).toEqual({ kind: "failed", closes: true, full: false });
    expect(player(server, browser)).toBe("NAVIGATEUR");
    expect(gifts(server)).toHaveLength(0);
    expect(readPassage(browser.storage)).toEqual({ step: "type" });
    writeArrival(browser.storage, null);
    expect(await retry(there)).toBe("ready");
  });

  it("un secret tiré, sans code encore : le don part", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const code = codeOn(await showCode(server, app));
    writeArrival(browser.storage, { ...waiting, code: null });
    const there = await typeCode(server, browser, code);
    expect(await there.rest()).toBe("ready");
  });
});

describe("une autre partie s'ouvre pendant le don", () => {
  it("une partie arrivée pendant le don s'ouvre quand l'autre est prise", async () => {
    const { server, browser, app, openOther } = withOther({ harvests: 0 });
    const here = await showCode(server, app);
    const there = await typeCode(server, browser, codeOn(here));
    expect(await there.rest()).toBe("ready");
    openOther(browser);
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(await resumeGiving(depsOf(server, browser))).toEqual({ kind: "play" });
    expect(readPassage(browser.storage)).toBeNull();
    expect(player(server, browser)).toBe("AUTRE");
    expect(player(server, app)).toBe("NAVIGATEUR");
  });
});

describe("l'appareil qui n'a plus la partie se tait (ADR 0237)", () => {
  async function leaving(silence: (access: string) => Promise<void>) {
    const { server, app } = table({ harvests: 9 });
    const here = await showCode(server, device());
    await typeCode(server, app, codeOn(here));
    const deps = { ...depsOf(server, app), silence };
    const arrive = async () => {
      void here.desk?.poll();
      await expect.poll(() => here.desk?.view().kind).toBe("done");
    };
    return { server, app, deps, arrive };
  }

  it("dès que la partie est arrivée, avec son jeton, avant de l'oublier", async () => {
    const told: unknown[] = [];
    const { app, deps, arrive } = await leaving((access) => {
      told.push([access, readPassage(app.storage)?.step]);
      return Promise.resolve();
    });
    const give = readPassage(app.storage);
    if (give?.step !== "give") throw new Error("rien n'est donné");
    expect(await resumeGiving(deps)).toMatchObject({ kind: "ready" });
    expect(told).toEqual([]);
    await arrive();
    expect(await resumeGiving(deps)).toEqual({ kind: "gone" });
    expect(told).toEqual([[give.session.access, "give"]]);
  });

  it("gardée ici, elle continue de prévenir", async () => {
    let told = 0;
    const { deps } = await leaving(() => {
      told += 1;
      return Promise.resolve();
    });
    expect(await cancelGiving(deps)).toEqual({ kind: "play" });
    expect(told).toBe(0);
  });

  it("une panne en se taisant ne retient pas la partie", async () => {
    const { app, deps, arrive } = await leaving(() => Promise.reject(new Error("coupé")));
    await arrive();
    expect(await resumeGiving(deps)).toEqual({ kind: "gone" });
    expect(readPassage(app.storage)?.step).toBe("gone");
  });
});
