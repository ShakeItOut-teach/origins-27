import { describe, expect, it } from "vitest";
import { shelf } from "./keptServer.fixture";
import { hasLeft, openPassage, passageDoor } from "./passageDoor";
import { PASSAGE_KEY, passageStart, readPassage } from "./passageRecord";
import type { LinkReturn } from "./linkAddress";
import { SESSION_KEY } from "./session";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)";
const WAY_OUT = { step: "erase", secret: "s", loser: null };

describe("où la porte du passage se montre (ADR 0237)", () => {
  const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15";
  const door = (iphoneApp: boolean, userAgent: string, maxTouchPoints = 0) => {
    const found = passageDoor({ iphoneApp, userAgent, maxTouchPoints }, () =>
      Promise.resolve("open"),
    );
    return found === null ? null : [found.side, found.browser];
  };

  it("sur iPhone seulement, dans l'application comme dans le navigateur", () => {
    expect(door(false, `${IPHONE} Version/26.0 Safari/604.1`)).toEqual(["browser", "safari"]);
    expect(door(false, `${IPHONE} CriOS/140.0 Safari/604.1`)).toEqual(["browser", "chrome"]);
    expect(door(true, IPHONE)).toEqual(["app", "safari"]);
    expect(door(false, "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0")).toBeNull();
    expect(door(false, "Mozilla/5.0 (Linux; Android 15) Chrome/140.0", 5)).toBeNull();
  });

  it("un iPad qui s'annonce comme un Mac a la porte, un vrai Mac non", () => {
    const safari = `${MAC} Version/26.0 Safari/605.1.15`;
    expect(door(false, safari, 5)).toEqual(["browser", "safari"]);
    expect(door(false, `${MAC} CriOS/140.0 Safari/605.1.15`, 5)).toEqual(["browser", "chrome"]);
    expect(door(false, safari, 0)).toBeNull();
  });

  it("un autre navigateur d'iPhone n'est pas pris pour Safari", () => {
    const others = [
      "FxiOS/140.0 Mobile/15E148 Safari/605.1.15",
      "Version/26.0 EdgiOS/140 Safari/604.1",
    ];
    for (const other of [...others, "Version/26.0 Mobile/15E148 Safari/604.1 Autre/1"])
      expect(door(false, `${IPHONE} ${other}`)).toEqual(["browser", "other"]);
    const mobile = "Version/26.0 Mobile/15E148 Safari/604.1";
    expect(door(false, `${IPHONE} ${mobile}`)).toEqual(["browser", "safari"]);
  });
});

describe("ouvrir le passage", () => {
  const opened = async (
    saved: unknown,
    finish: (storage: ReturnType<typeof shelf>) => Promise<void> = () => Promise.resolve(),
    refuses = false,
  ) => {
    const storage = shelf(saved === null ? {} : { [PASSAGE_KEY]: JSON.stringify(saved) });
    let reloads = 0;
    const deps = { storage, finish: () => finish(storage), reload: () => (reloads += 1) };
    if (refuses) storage.refuses.add(PASSAGE_KEY);
    const said = await openPassage(deps, "type");
    return { step: readPassage(storage)?.step, reloads, said };
  };

  it("note l'étape demandée, puis recharge", async () => {
    expect(await opened(null)).toEqual({ step: "type", reloads: 1, said: "open" });
  });

  it("un départ en cours n'est jamais remplacé", async () => {
    expect(await opened({ step: "gone" })).toEqual({ step: "gone", reloads: 1, said: "open" });
  });

  it("un stockage plein se dit, sans recharger", async () => {
    const full = await opened(null, undefined, true);
    expect(full).toEqual({ step: undefined, reloads: 0, said: "full" });
  });

  it("un effacement en attente se finit d'abord ; coupé, il se dit, sans recharger", async () => {
    const done = await opened(WAY_OUT, (storage) => {
      storage.setItem(PASSAGE_KEY, "");
      return Promise.resolve();
    });
    expect(done).toEqual({ step: "type", reloads: 1, said: "open" });
    const cut = await opened(WAY_OUT, () => Promise.reject(new Error("coupé")));
    expect(cut).toEqual({ step: "erase", reloads: 0, said: "failed" });
  });
});

describe("ce que la page fait en s'ouvrant", () => {
  const SESSION = '{"access":"a","refresh":"r"}';
  const start = (
    saved: string | null,
    at: { newApp?: boolean; link?: LinkReturn["kind"] } = {},
  ) => {
    const { newApp = false, link = "none" } = at;
    const storage = shelf(saved === null ? {} : { [PASSAGE_KEY]: saved });
    if (!newApp) storage.setItem(SESSION_KEY, SESSION);
    return [passageStart(storage, { newApp, link }), readPassage(storage)?.step ?? null];
  };

  it("l'application neuve demande ; une partie déjà là, jamais", () => {
    expect(start(null, { newApp: true })).toEqual(["ask", null]);
    expect(start(null)).toEqual([null, null]);
  });

  it("revenue par un lien, elle ne demande rien et lâche ce qui n'engage à rien", () => {
    expect(start(null, { newApp: true, link: "code" })).toEqual([null, null]);
    expect(start(null, { newApp: true, link: "refused" })).toEqual([null, null]);
    expect(start('{"step":"find"}', { link: "code" })).toEqual([null, null]);
    expect(start('{"step":"type"}', { link: "refused" })).toEqual([null, null]);
    const give = { step: "give", receipt: "r", code: "1", session: JSON.parse(SESSION) as unknown };
    expect(start(JSON.stringify(give), { link: "code" })).toEqual(["resume", "give"]);
  });

  it("un lien mort ne fait pas oublier où est la partie", () => {
    expect(start('{"step":"gone"}', { link: "refused" })).toEqual(["resume", "gone"]);
    expect(start('{"step":"gone"}', { link: "code" })).toEqual([null, "gone"]);
  });

  it("un effacement à finir n'empêche pas de jouer", () => {
    expect(start(JSON.stringify(WAY_OUT))).toEqual(["finish", "erase"]);
  });

  it("une valeur abîmée ne bloque pas le jeu (F-19)", () => {
    for (const saved of ["{", "[]", "null", '{"step":"ailleurs"}', '{"step":"give"}'])
      expect(start(saved)).toEqual([null, null]);
  });

  it("un vieux navigateur sans « Object.hasOwn » ouvre quand même le jeu", () => {
    const { hasOwn } = Object;
    Object.defineProperty(Object, "hasOwn", { value: undefined, configurable: true });
    const seen = ["gone", "toString"].map((step) => {
      try {
        return start(JSON.stringify({ step }));
      } catch {
        return null;
      }
    });
    Object.defineProperty(Object, "hasOwn", { value: hasOwn, configurable: true, writable: true });
    expect(seen).toEqual([
      ["resume", "gone"],
      [null, null],
    ]);
  });

  it("un autre onglet ne se recharge que si la partie est partie", () => {
    const left = (step: unknown) => hasLeft(shelf({ [PASSAGE_KEY]: JSON.stringify(step) }));
    expect(left({ step: "gone" })).toBe(true);
    expect(left({ step: "find" })).toBe(false);
    expect(left(WAY_OUT)).toBe(false);
  });
});
