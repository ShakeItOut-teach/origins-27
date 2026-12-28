import { describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { finishErasing, resumeReceiving } from "./passageReceive";
import { freshReports, readReportsSeen } from "./reports-seen";
import { depsOf, openGate, slipIn } from "./passageServer.fixture";
import type { Device, Page } from "./passageServer.fixture";
import {
  chosen,
  codeOn,
  listed,
  player,
  showCode,
  table,
  typeCode,
  until,
  withOther,
} from "./passageTable.fixture";

async function choosing() {
  const t = table({ harvests: 9 });
  const { server, browser, app } = t;
  await typeCode(server, browser, codeOn(await showCode(server, app)));
  const one = openGate(server, app);
  expect(await one.rest()).toBe("choice");
  return { ...t, one };
}

const pick = (page: Page, keep: "coming" | "here") =>
  until(page, (desk) => {
    desk.pick(keep);
  });

const counted = (at: Device): number => {
  countGesturesOn(null);
  return pendingGestures(at.storage).passageErased ?? 0;
};

describe("ce que dit et compte la fin (C-17)", () => {
  it.each([
    ["coming", false],
    ["here", true],
  ] as const)(
    "garder « %s » : l'écran sait laquelle reste, même relu plus tard",
    async (keep, stayed) => {
      const { server, app, one } = await choosing();
      countGesturesOn(app.storage);
      server.cuts.set("/supprimer", 500);
      await pick(one, keep);
      await until(one, (desk) => {
        desk.erase();
      });
      expect(one.desk?.view()).toMatchObject({ kind: "done", stayed });
      expect(await resumeReceiving(depsOf(server, app))).toMatchObject({ kind: "done", stayed });
      server.cuts.clear();
      await finishErasing(depsOf(server, app));
      expect(server.erased).toHaveLength(1);
      expect(counted(app)).toBe(1);
    },
  );

  it.each([
    ["coming", 1],
    ["here", 2],
  ] as const)("garder « %s » : %i rapport encore neuf", async (keep, count) => {
    const { server, app, one } = await choosing();
    await pick(one, keep);
    await until(one, (desk) => {
      desk.erase();
    });
    const { now } = server.time;
    const reports = [{ at: now - 60_000 }, { at: now + 60_000 }];
    expect(freshReports(reports, readReportsSeen(app.storage))).toBe(count);
  });

  it.each([
    ["au palier 0", { state: { tier: 0 } }, true, false],
    ["une sorte ouverte", { state: { tier: 1 } }, true, true],
    ["l'appareil n'en reçoit pas", { state: { tier: 1 } }, false, false],
    ["palier inconnu", { error: "saison close" }, true, false],
  ])("les notifications ne se disent qu'ouvertes : %s", async (_, body, canPush, notify) => {
    const { server, one } = await choosing();
    server.more.set("etat", () => ["error" in body ? 403 : 200, body]);
    vi.stubGlobal("window", {
      ...(canPush ? { PushManager: 1, Notification: 1 } : {}),
      matchMedia: () => ({ matches: true }),
    });
    vi.stubGlobal("navigator", { serviceWorker: 1, userAgent: "iPhone", maxTouchPoints: 5 });
    await pick(one, "coming");
    await until(one, (desk) => {
      desk.erase();
    });
    vi.unstubAllGlobals();
    expect(one.desk?.view()).toEqual({ kind: "done", stayed: false, notify });
  });

  it.each(["coming", "here"] as const)(
    "garder « %s » : l'ouverture se dit un retour",
    async (keep) => {
      const { server, one } = await choosing();
      const bodies: unknown[] = [];
      server.more.set("etat", ({ body }) => {
        bodies.push(body);
        return [200, { state: { tier: 0 } }];
      });
      await pick(one, keep);
      await until(one, (desk) => {
        desk.erase();
      });
      expect(bodies).toEqual([{ retour: true }]);
    },
  );

  it("un compte vide effacé tout seul ne compte pas comme un choix", async () => {
    const { server, browser, app } = table({ harvests: 0 });
    countGesturesOn(app.storage);
    const here = await showCode(server, app);
    await typeCode(server, browser, codeOn(here));
    await here.desk?.poll();
    expect(here.desk?.view()).toMatchObject({ kind: "done", stayed: false });
    expect(server.erased).toEqual(["APPLI"]);
    expect(counted(app)).toBe(0);
  });
});

describe("choisir la partie à garder (ADR 0237)", () => {
  it("une attente partie d'un autre onglet ne finit pas le choix à la place du joueur", async () => {
    const { server, app, one } = await choosing();
    const release = server.hold("attendre");
    const two = openGate(server, app);
    const three = openGate(server, app);
    await pick(one, "coming");
    one.desk?.erase();
    release();
    expect(await one.rest()).toBe("done");
    expect(server.erased).toEqual(["APPLI"]);
    expect(player(server, app)).toBe("NAVIGATEUR");
    await Promise.all([two.rest(), three.rest()]);
  });

  it("une autre partie s'ouvre pendant le renouvellement : le choix tient", async () => {
    const { server, browser, app, openOther } = withOther();
    await typeCode(server, browser, codeOn(await showCode(server, app)));
    const slipped = slipIn(server, "refresh_token", () => {
      openOther(app);
    });
    let isAged = false;
    server.watchers.push((path) => {
      if (!isAged && path.endsWith("/etat")) {
        isAged = true;
        server.expire();
      }
      return null;
    });
    const page = await chosen(slipped, app, "coming");
    expect(page.desk?.view()).toMatchObject({ kind: "failed", closes: false });
    expect(server.erased).toEqual([]);
    expect(
      await until(page, (desk) => {
        desk.retry();
      }),
    ).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.erased).toEqual(["APPLI"]);
    expect(listed(app)).toEqual(["AUTRE"]);
  });
});
