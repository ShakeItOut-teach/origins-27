import { describe, expect, it } from "vitest";
import { openGate, slipIn } from "./passageServer.fixture";
import type { Page } from "./passageServer.fixture";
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
