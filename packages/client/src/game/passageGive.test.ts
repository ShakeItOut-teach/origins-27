import { describe, expect, it } from "vitest";
import { KEPT_KEY } from "./keptGames";
import { resumeGiving } from "./passageGive";
import { PASSAGE_KEY, readPassage, savePassage } from "./passageRecord";
import { SESSION_KEY, depsOf, openGate, slipIn } from "./passageServer.fixture";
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
      here.desk?.poll();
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
    here.desk?.poll();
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
    here.desk?.poll();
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
