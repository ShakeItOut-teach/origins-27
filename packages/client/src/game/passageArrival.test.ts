import { describe, expect, it } from "vitest";
import { settleAddress } from "../addressBoot";
import type { Browser } from "../addressBoot";
import { deviceCrypto, readArrival, writeArrival } from "./newAddress";
import type { Answer } from "./keptServer.fixture";
import { SESSION_KEY, depsOf, openGate } from "./passageServer.fixture";
import type { Device, PassageServer } from "./passageServer.fixture";
import { codeOn, owned, player, showCode, table, typeCode, until } from "./passageTable.fixture";
import { cancelGiving } from "./passageGive";
import { savePassage } from "./passageRecord";

const OLD = "origins-27.pages.dev";
const CODE = "C".repeat(43);

function moveOf(server: PassageServer) {
  server.add("ANCIENNE", { game: 33, harvests: 30 });
  const { access, refresh } = server.issue("ANCIENNE");
  let taker: string | null = null;
  server.more.set("demenagement", ({ player: { id, harvests }, body }): Answer => {
    if (body.prendre !== CODE) return [200, { status: "unknown" }];
    if (taker === null && harvests > 0) return [200, { status: "conflict" }];
    taker ??= id;
    if (taker !== id) return [200, { status: "gone" }];
    return [200, { status: "moved", session: { access, refresh } }];
  });
}

function load(server: PassageServer, { storage, locks }: Device, hash = "") {
  const browser: Browser = {
    ...{ storage: () => storage as unknown as Storage, locks, ...deviceCrypto(crypto) },
    location: { hostname: "origins27.com", pathname: "/", search: "", hash },
    referrer: "",
    fetch: (input, init) => server.fetchLike(input, init),
    now: () => server.time.now,
    push: () => Promise.resolve(null),
    ...{ later: () => undefined, wait: () => undefined, reload: () => undefined },
    ...{ eraseHash: () => undefined, restoreHash: () => undefined, go: () => undefined },
  };
  return settleAddress({ url: "https://serveur.test", key: "k" }, browser);
}

const awaits = ({ storage }: Device): void => {
  writeArrival(storage, { device: "S".repeat(43), from: OLD, code: null });
};
const arrives = (server: PassageServer, at: Device) =>
  load(server, at, `#demenagement=${CODE}`).then((boot) => boot?.view ?? null);

async function givenAway() {
  const { server, browser, app } = table({ harvests: 0 });
  const here = await showCode(server, app);
  const there = await typeCode(server, browser, codeOn(here));
  expect(await there.rest()).toBe("ready");
  const taken = async (): Promise<void> => {
    void here.desk?.poll();
    await expect.poll(() => here.desk?.view().kind).toBe("done");
    expect(player(server, app)).toBe("NAVIGATEUR");
  };
  moveOf(server);
  awaits(browser);
  return { server, browser, app, taken };
}

async function opens(server: PassageServer, at: Device): Promise<string> {
  await load(server, at);
  return openGate(server, at).rest();
}

function cutAfterTaking() {
  const { server, browser, app } = table({ harvests: 9 });
  server.add("PROVISOIRE");
  browser.storage.setItem(SESSION_KEY, JSON.stringify(server.issue("PROVISOIRE")));
  moveOf(server);
  awaits(browser);
  const cut = async (): Promise<void> => {
    server.breakOnce("demenagement", 1, "lost");
    expect(await arrives(server, browser)).toEqual({ kind: "unreachable" });
    expect(readArrival(browser.storage)?.code).toBe(CODE);
  };
  return { server, browser, app, cut };
}

describe("une partie arrive de l'ancienne adresse pendant un passage (ADR 0132 et 0237)", () => {
  it("la partie d'ici est déjà dans l'application : celle qui arrive s'ouvre", async () => {
    const { server, browser, app, taken } = await givenAway();
    await taken();
    expect(await opens(server, browser)).toBe("gone");
    expect(await arrives(server, browser)).toEqual({ kind: "moved" });
    expect(player(server, browser)).toBe("ANCIENNE");
    expect(await openGate(server, browser).rest()).toBe("play");
    expect(await opens(server, browser)).toBe("play");
    expect(player(server, browser)).toBe("ANCIENNE");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.reused).toEqual([]);
  });

  it("la partie d'ici part pour l'application : celle qui arrive s'ouvre une fois l'autre partie", async () => {
    const { server, browser, app, taken } = await givenAway();
    expect(await arrives(server, browser)).toEqual({ kind: "moved" });
    await taken();
    await opens(server, browser);
    expect(player(server, browser)).toBe("ANCIENNE");
    expect(await opens(server, browser)).toBe("play");
    expect(player(server, browser)).toBe("ANCIENNE");
    expect(player(server, app)).toBe("NAVIGATEUR");
    expect(server.reused).toEqual([]);
  });

  it("la partie d'ici part, une autre arrive, puis le joueur annule : les deux restent", async () => {
    const { server, browser, app } = await givenAway();
    expect(await arrives(server, browser)).toEqual({ kind: "moved" });
    expect(await cancelGiving(depsOf(server, browser))).toEqual({ kind: "play" });
    expect(await opens(server, browser)).toBe("play");
    expect(player(server, browser)).toBe("NAVIGATEUR");
    expect(await owned(server, [browser, app])).toEqual(
      expect.arrayContaining(["NAVIGATEUR", "ANCIENNE"]),
    );
    expect(server.reused).toEqual([]);
  });

  it("le compte provisoire a pris le code, sa réponse s'est perdue : un autre onglet ne le donne pas", async () => {
    const { server, browser, app, cut } = cutAfterTaking();
    const code = codeOn(await showCode(server, app));
    savePassage(browser.storage, { step: "type" });
    const other = openGate(server, browser);
    await other.rest();
    await until(other, (desk) => {
      desk.look(code);
    });
    expect(other.desk?.view().kind).toBe("confirm");
    await cut();
    await until(other, (desk) => {
      desk.give(code);
    });
    expect.soft(player(server, browser)).toBe("PROVISOIRE");
    expect.soft(server.rows.at(-1)?.de ?? null).toBeNull();
    expect(await arrives(server, browser)).toEqual({ kind: "moved" });
    expect(player(server, browser)).toBe("ANCIENNE");
    expect(server.reused).toEqual([]);
  });

  it("la partie d'ici est dans l'application, le joueur la redemande puis renonce : celle qui arrive s'ouvre", async () => {
    const { server, browser, taken } = await givenAway();
    await taken();
    await opens(server, browser);
    const page = openGate(server, browser);
    await page.rest();
    await until(page, (desk) => {
      desk.bringBack();
    });
    expect(page.desk?.view().kind).toBe("code");
    expect(await arrives(server, browser)).toEqual({ kind: "moved" });
    const again = openGate(server, browser);
    await again.rest();
    await until(again, (desk) => {
      desk.close();
    });
    expect(await opens(server, browser)).toBe("play");
    expect(player(server, browser)).toBe("ANCIENNE");
    expect(server.reused).toEqual([]);
  });
});
