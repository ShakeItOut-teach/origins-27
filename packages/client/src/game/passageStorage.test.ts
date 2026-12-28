import { describe, expect, it } from "vitest";
import { KEPT_KEY } from "./keptGames";
import { PASSAGE_KEY, readPassage, savePassage } from "./passageRecord";
import { SESSION_KEY, openGate } from "./passageServer.fixture";
import {
  codeOn,
  hasToken,
  listed,
  player,
  showCode,
  table,
  typeCode,
  until,
  withOther,
} from "./passageTable.fixture";
import { SAVE_KEY } from "./store";

const FULL = { kind: "failed", full: true };

describe("un appareil sans place le dit, et rien ne se perd (G-38)", () => {
  it("à l'arrivée, l'écran le dit, et la partie arrive dès qu'il y a de la place", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    app.storage.refuses.add(PASSAGE_KEY);
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view()).toEqual({ ...FULL, closes: true });
    expect(readPassage(app.storage)?.step).toBe("wait");
    app.storage.refuses.clear();
    expect(
      await until(here, (desk) => {
        desk.retry();
      }),
    ).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
  });

  it("une écriture refusée une seule fois : l'état du jeu, relu au serveur, laisse sa place", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    app.storage.setItem(SAVE_KEY, "relu au serveur");
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    app.storage.refusesOnce.add(PASSAGE_KEY);
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(app.storage.items.has(SAVE_KEY)).toBe(false);
    expect(player(server, app)).toBe("NAVIGATEUR");
  });

  it.each([
    ["la session", SESSION_KEY, false],
    ["la liste des parties gardées", KEPT_KEY, true],
  ])(
    "%s refusée une seule fois : l'état du jeu laisse sa place, la partie revient",
    async (_, key, other) => {
      const { server, browser, app, openOther } = withOther();
      const there = await typeCode(server, browser, codeOn(await showCode(server, app)));
      if (other) openOther(browser);
      browser.storage.setItem(SAVE_KEY, "relu au serveur");
      browser.storage.refusesOnce.add(key);
      expect(
        await until(there, (desk) => {
          desk.cancel();
        }),
      ).toBe("play");
      expect(browser.storage.items.has(SAVE_KEY)).toBe(false);
      expect(player(server, browser)).toBe("NAVIGATEUR");
      expect(listed(browser)).toEqual(other ? ["AUTRE"] : []);
    },
  );

  it("don accepté mais heure non gardée : le don n'est ni renvoyé tout seul, ni repris", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const here = await showCode(server, app);
    savePassage(browser.storage, { step: "type" });
    const there = openGate(server, browser);
    await there.rest();
    await until(there, (desk) => {
      desk.look(codeOn(here));
    });
    server.watchers.push((path) => {
      if (path.endsWith("/passage-code")) browser.storage.fill();
      return null;
    });
    await until(there, (desk) => {
      desk.give(codeOn(here));
    });
    expect(there.desk?.view()).toEqual({ ...FULL, closes: false });
    const gifts = () => server.sentTo("/passage-code").filter(({ body }) => hasToken(body, "recu"));
    expect(gifts()).toHaveLength(1);
    for (let time = 0; time < 5; time += 1) void there.desk?.poll();
    expect(await there.rest()).toBe("failed");
    expect(gifts()).toHaveLength(1);
    expect(server.calls.some(({ body }) => hasToken(body, '"annuler":true'))).toBe(false);
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
  });

  it("la liste des parties gardées est pleine : même écran", async () => {
    const { server, browser, app, openOther } = withOther();
    const there = await typeCode(server, browser, codeOn(await showCode(server, app)));
    openOther(browser);
    browser.storage.refuses.add(KEPT_KEY);
    await until(there, (desk) => {
      desk.cancel();
    });
    expect(there.desk?.view()).toEqual({ ...FULL, closes: false });
    expect(listed(browser)).toEqual([]);
  });

  it("une session qu'on ne peut pas garder arrête tout avant d'afficher un code mort-né", async () => {
    const { server, app } = table();
    const page = openGate(server, app);
    app.storage.refuses.add(SESSION_KEY);
    await until(page, (desk) => {
      desk.find();
    });
    expect(page.desk?.view()).toMatchObject(FULL);
    expect(server.sentTo("signup")).toHaveLength(1);
    app.storage.refuses.clear();
    expect(
      await until(page, (desk) => {
        desk.retry();
      }),
    ).toBe("code");
  });

  it("une panne du serveur n'accuse pas la place", async () => {
    const { server, app } = table();
    server.cuts.set("/passage", 500);
    const page = openGate(server, app);
    await until(page, (desk) => {
      desk.find();
    });
    expect(page.desk?.view()).toEqual({ kind: "failed", closes: true, full: false });
  });
});
