import { describe, expect, it } from "vitest";
import { PASSAGE_KEY, readPassage, savePassage } from "./passageRecord";
import { SESSION_KEY, openGate, reachable, slipIn } from "./passageServer.fixture";
import type { Device, Page, PassageServer } from "./passageServer.fixture";
import {
  codeOn,
  listed,
  player,
  showCode,
  table,
  typeCode,
  until,
  withOther,
} from "./passageTable.fixture";

const close = (page: Page) =>
  until(page, (desk) => {
    desk.close();
  });
const renew = (page: Page) =>
  until(page, (desk) => {
    desk.find();
  });
const retry = (page: Page) =>
  until(page, (desk) => {
    desk.retry();
  });

function loseMoved(server: PassageServer): () => boolean {
  let isLost = false;
  server.watchers.push((path) => {
    if (isLost || !path.endsWith("/passage") || server.rows.every(({ state }) => state === "open"))
      return null;
    isLost = true;
    return "lost";
  });
  return () => isLost;
}

const isGone = (server: PassageServer): boolean =>
  server.rows.some(({ state }) => state === "gone");

async function lostArrival(harvests: number | null, keep: "coming" | "here" | null = null) {
  const t = withOther(harvests === null ? null : { harvests });
  const here = await showCode(t.server, t.app);
  await typeCode(t.server, t.browser, codeOn(here));
  if (keep !== null) {
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("choice");
    await until(here, (desk) => {
      desk.pick(keep);
    });
  }
  const lost = loseMoved(t.server);
  if (keep === null) void here.desk?.poll();
  else
    await until(here, (desk) => {
      desk.erase();
    });
  await expect.poll(lost).toBe(true);
  await expect.poll(() => isGone(t.server)).toBe(true);
  return { ...t, here };
}

describe("fermer ne jette jamais la seule clé d'une partie (ADR 0237)", () => {
  it.each([
    ["dans l'application neuve", null, null, "NAVIGATEUR", ["neuf-1"]],
    ["dans une application vide", 0, null, "NAVIGATEUR", ["APPLI"]],
    ["celle qui arrive confirmée", 9, "coming", "NAVIGATEUR", ["APPLI"]],
    ["celle d'ici confirmée", 9, "here", "APPLI", ["NAVIGATEUR"]],
  ] as const)(
    "après une réponse perdue, fermer fait arriver la partie : %s",
    async (_, harvests, keep, kept, erased) => {
      const { server, app, here } = await lostArrival(harvests, keep);
      expect(await close(here)).toBe("done");
      expect(player(server, app)).toBe(kept);
      expect(server.erased).toEqual(erased.map((id) => (id === "neuf-1" ? server.erased[0] : id)));
      expect(server.players.has(kept)).toBe(true);
      expect(readPassage(app.storage)).toBeNull();
    },
  );

  it("un nouveau code aussi : la partie arrive, aucun code ne la remplace", async () => {
    const { server, app, here } = await lostArrival(0);
    expect(await renew(here)).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.rows).toHaveLength(1);
  });

  it("sans réseau, le jeu s'ouvre, la clé reste sans rien d'armé, et la partie arrive ensuite", async () => {
    const { server, app, here } = await lostArrival(9, "coming");
    server.cuts.set("/passage", 500);
    expect(await close(here)).toBe("play");
    expect(readPassage(app.storage)).toMatchObject({ step: "wait", keep: null });
    server.cuts.clear();
    expect(await openGate(server, app).rest()).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.erased).toEqual([]);
    expect(listed(app)).toEqual(["APPLI"]);
    expect(reachable(server, app.storage)).toEqual(expect.arrayContaining(["NAVIGATEUR", "APPLI"]));
  });

  it("sans réseau, un nouveau code n'écrase rien", async () => {
    const { server, app, here } = await lostArrival(0);
    const wait = app.storage.getItem(PASSAGE_KEY);
    server.cuts.set("/passage", 500);
    expect(await renew(here)).toBe("failed");
    expect(app.storage.getItem(PASSAGE_KEY)).toBe(wait);
    server.cuts.clear();
    expect(await retry(here)).toBe("done");
  });

  it.each([null, 0])(
    "fermer pendant une attente en vol montre la partie arrivée (partie d'ici : %s)",
    async (harvests) => {
      const { server, browser, app } = table(harvests === null ? null : { harvests });
      const here = await showCode(server, app);
      await typeCode(server, browser, codeOn(here));
      const release = server.hold("attendre");
      void here.desk?.poll();
      await expect.poll(() => isGone(server)).toBe(true);
      here.desk?.close();
      release();
      expect(await here.rest()).toBe("done");
      expect(player(server, app)).toBe("NAVIGATEUR");
    },
  );

  it("un appareil plein à l'arrivée : fermer ouvre le jeu et ne perd rien", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    await typeCode(server, browser, codeOn(await showCode(server, app)));
    const here = openGate(
      slipIn(server, '"choisi":true', () => app.storage.fill()),
      app,
    );
    expect(await here.rest()).toBe("choice");
    await until(here, (desk) => {
      desk.pick("coming");
    });
    await until(here, (desk) => {
      desk.erase();
    });
    expect(here.desk?.view()).toMatchObject({ kind: "failed", closes: true, full: true });
    expect(await close(here)).toBe("play");
    expect(readPassage(app.storage)).toMatchObject({ step: "wait", keep: null });
    expect(player(server, app)).toBe("APPLI");
    expect(isGone(server)).toBe(true);
  });

  it("décider plus tard : le navigateur retrouve sa partie tout de suite", async () => {
    const { server, browser, app } = table({ harvests: 9 });
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("choice");
    expect(await close(here)).toBe("play");
    expect(await openGate(server, browser).rest()).toBe("play");
    expect(player(server, browser)).toBe("NAVIGATEUR");
  });
});

describe("la partie du moment a changé pendant le passage", () => {
  it("après une réponse perdue : la partie arrive, l'autre reste gardée", async () => {
    const { server, app, openOther, here } = await lostArrival(9, "coming");
    openOther(app);
    expect(await retry(here)).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.erased).toEqual([]);
    expect(listed(app)).toEqual(expect.arrayContaining(["AUTRE", "APPLI"]));
  });

  it("rien n'était parti : le code ne sert plus, et le navigateur garde sa partie", async () => {
    const { server, browser, app, openOther } = withOther();
    const here = await showCode(server, app);
    openOther(app);
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("expired");
    expect(await renew(here)).toBe("code");
    expect(server.rows.map(({ state }) => state)).toEqual(["off", "open"]);
    expect(player(server, browser)).toBe("NAVIGATEUR");
  });
});

describe("un seul onglet écrit l'étape à la fois", () => {
  it("un nouveau code demandé pendant qu'un autre onglet reçoit la partie n'écrase rien", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    const one = await showCode(server, app);
    const two = openGate(server, app);
    await two.rest();
    await typeCode(server, browser, codeOn(one));
    loseMoved(server);
    const release = server.hold("attendre");
    void one.desk?.poll();
    await expect.poll(() => isGone(server)).toBe(true);
    two.desk?.find();
    release();
    expect(await two.rest()).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.erased).toEqual(["APPLI"]);
  });

  it("l'appareil refuse d'écrire en fermant : l'écran répond encore", async () => {
    const { server, browser, app } = table();
    savePassage(browser.storage, { step: "gone" });
    browser.storage.setItem(SESSION_KEY, "");
    const back = openGate(server, browser);
    await back.rest();
    await until(back, (desk) => {
      desk.bringBack();
    });
    const wait = browser.storage.getItem(PASSAGE_KEY);
    browser.storage.refuses.add(PASSAGE_KEY);
    expect(await close(back)).toBe("failed");
    expect(back.desk?.busy()).toBe(false);
    expect(browser.storage.getItem(PASSAGE_KEY)).toBe(wait);
    browser.storage.refuses.clear();
    expect(await retry(back)).toBe("gone");
    expect(app.storage.getItem(PASSAGE_KEY)).toBeNull();
  });
});

describe("ramener sa partie ici", () => {
  async function comingBack() {
    const t = withOther({ harvests: 9 });
    t.browser.storage.setItem(SESSION_KEY, "");
    savePassage(t.browser.storage, { step: "gone" });
    const back = openGate(t.server, t.browser);
    await back.rest();
    const bring = () =>
      until(back, (desk) => {
        desk.bringBack();
      });
    return { ...t, back, bring };
  }
  const guestIn = ({ storage }: Device) => {
    const passage = readPassage(storage);
    return passage?.step === "wait" ? passage.guest : null;
  };

  it("le compte qui attend ne prend jamais la place d'une partie", async () => {
    const { server, browser, app, back, bring } = await comingBack();
    expect(await bring()).toBe("code");
    expect(browser.storage.getItem(SESSION_KEY)).toBe("");
    expect(guestIn(browser)).not.toBeNull();
    await typeCode(server, app, codeOn(back));
    void back.desk?.poll();
    await expect.poll(() => back.desk?.view().kind).toBe("done");
    expect(player(server, browser)).toBe("APPLI");
    expect(server.erased).toHaveLength(1);
    expect(listed(browser)).toEqual([]);
  });

  it("ce compte retiré par le ménage n'enferme personne", async () => {
    const { server, browser, app, back, bring } = await comingBack();
    await bring();
    for (const id of server.players.keys()) if (id.startsWith("neuf")) server.players.delete(id);
    server.rows.length = 0;
    const later = openGate(server, browser);
    expect(await later.rest()).toBe("code");
    await typeCode(server, app, codeOn(later));
    void later.desk?.poll();
    await expect.poll(() => later.desk?.view().kind).toBe("done");
    expect(player(server, browser)).toBe("APPLI");
    expect(back.desk?.busy()).toBe(false);
  });

  it("une partie ouverte par un lien pendant ce temps n'est jamais écrasée", async () => {
    const t = await comingBack();
    const slipped = slipIn(t.server, "signup", () => {
      t.openOther(t.browser);
    });
    const back = openGate(slipped, t.browser);
    await back.rest();
    expect(
      await until(back, (desk) => {
        desk.bringBack();
      }),
    ).toBe("code");
    expect(player(t.server, t.browser)).toBe("AUTRE");
    await typeCode(t.server, t.app, codeOn(back));
    void back.desk?.poll();
    await expect.poll(() => back.desk?.view().kind).toBe("done");
    expect(player(t.server, t.browser)).toBe("APPLI");
    expect(listed(t.browser)).toEqual(["AUTRE"]);
    expect(reachable(t.server, t.browser.storage)).toContain("AUTRE");
  });

  it("sans réseau, « Réessayer » reste seul, et fermer n'ouvre pas de jeu vide", async () => {
    const { server, browser, back, bring } = await comingBack();
    await bring();
    server.cuts.set("/passage", 500);
    expect(await close(back)).toBe("failed");
    expect(back.desk?.view()).toMatchObject({ closes: false });
    expect(readPassage(browser.storage)?.step).toBe("wait");
    server.cuts.clear();
    expect(await retry(back)).toBe("gone");
  });
});
