import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Browser } from "./addressBoot";
import { device } from "./game/passageServer.fixture";
import { PASSAGE_KEY } from "./game/passageRecord";
import { settlePassage } from "./passageBoot";
import { CrashScreen } from "./ui/CrashScreen";

const room = vi.hoisted(() => ({
  entered: [] as string[],
  finished: 0,
  finish: () => Promise.resolve(),
}));

vi.mock("./passageRoom", () => ({
  enterPassage: (place: { readonly side: string }, start: string): Promise<void> => {
    room.entered.push(`${place.side} ${start}`);
    return Promise.resolve();
  },
  finishPassage: () => {
    room.finished += 1;
    return room.finish();
  },
}));

let heard: (event: { readonly key: string | null }) => void = () => undefined;

beforeEach(() => {
  Object.assign(room, { entered: [], finished: 0 });
  room.finish = () => Promise.resolve();
  vi.stubGlobal("window", {
    addEventListener: (_: string, run: typeof heard) => {
      heard = run;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const SESSION = { access: "a", refresh: "r" };
const IPHONE = "Mozilla/5.0 (iPhone) CriOS/140";
const settled = () => new Promise((done) => setTimeout(done, 0));

function visit(saved: unknown, at: { iphoneApp?: boolean; session?: boolean; off?: boolean } = {}) {
  const { iphoneApp = false, session = true, off = false } = at;
  const { storage } = device(session ? SESSION : null);
  if (saved !== null) storage.setItem(PASSAGE_KEY, JSON.stringify(saved));
  const drawn: ReactElement[] = [];
  const count = { reloads: 0 };
  const browser = {
    storage: () => storage,
    reload: () => (count.reloads += 1),
  } as unknown as Browser;
  const door = settlePassage({
    ...{ browser, iphoneApp, byLink: false, userAgent: IPHONE, lang: () => "fr" as const },
    server: off ? null : { url: "https://serveur.test", key: "k" },
    render: (page) => drawn.push(page as ReactElement),
  });
  return { door, drawn, count, storage };
}

describe("la porte du passage au chargement (ADR 0237)", () => {
  it("une partie ordinaire s'ouvre sans rien charger de plus", async () => {
    expect(await visit(null).door).toMatchObject({ side: "browser", browser: "chrome" });
    expect(room.entered).toEqual([]);
    expect(room.finished).toBe(0);
  });

  it("sans serveur, il n'y a pas de passage", async () => {
    expect(await visit({ step: "gone" }, { off: true }).door).toBeNull();
    expect(room.entered).toEqual([]);
  });

  it("l'application neuve demande ; un départ en cours reprend", async () => {
    await visit(null, { iphoneApp: true, session: false }).door;
    await visit({ step: "gone" }).door;
    expect(room.entered).toEqual(["app ask", "browser resume"]);
  });

  it("un effacement à finir part en arrière-plan, et sa panne n'empêche pas de jouer", async () => {
    room.finish = () => Promise.reject(new Error("coupé"));
    const erase = { step: "erase", secret: "s", loser: SESSION };
    expect(await visit(erase).door).not.toBeNull();
    await settled();
    expect(room.finished).toBe(1);
    expect(room.entered).toEqual([]);
  });

  it("un autre onglet qui emporte la partie recharge celui-ci, pas un simple début", async () => {
    const { door, count, storage } = visit(null);
    await door;
    storage.setItem(PASSAGE_KEY, JSON.stringify({ step: "find" }));
    heard({ key: PASSAGE_KEY });
    expect(count.reloads).toBe(0);
    storage.setItem(PASSAGE_KEY, JSON.stringify({ step: "gone" }));
    heard({ key: "autre" });
    expect(count.reloads).toBe(0);
    heard({ key: PASSAGE_KEY });
    expect(count.reloads).toBe(1);
  });
});

describe("le morceau du passage n'arrive pas", () => {
  it("la page de panne se montre, la partie en route ne s'ouvre pas deux fois", async () => {
    vi.resetModules();
    vi.doMock("./passageRoom", () => {
      throw new Error("morceau absent");
    });
    const { settlePassage: settle } = await import("./passageBoot");
    const { storage } = device(SESSION);
    storage.setItem(PASSAGE_KEY, JSON.stringify({ step: "gone" }));
    const drawn: ReactElement[] = [];
    let opened = false;
    void settle({
      ...{ iphoneApp: false, byLink: false, userAgent: IPHONE, lang: () => "fr" as const },
      browser: { storage: () => storage, reload: () => undefined } as unknown as Browser,
      server: { url: "https://serveur.test", key: "k" },
      render: (page) => drawn.push(page as ReactElement),
    }).then(() => (opened = true));
    await expect.poll(() => drawn.length).toBe(1);
    expect((drawn[0]?.type as { readonly name: string }).name).toBe(CrashScreen.name);
    expect(opened).toBe(false);
  });
});
