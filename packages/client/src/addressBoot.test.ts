// L'entrée du déménagement (ADR 0132), avant que le jeu ne s'ouvre : ce qu'elle laisse faire,
// dans quel ordre, et qu'elle ne fige jamais la page. Les parcours complets sont dans
// `game/newAddressMove.test.ts`.
import { describe, expect, it } from "vitest";
import { SETTLE_MS, moveAgain, postTo, settleAddress } from "./addressBoot";
import { CALL_MS } from "./game/callTime";
import { SERVER, createWorld, urlOf } from "./game/addressWorld.fixture";
import { ARRIVAL_KEY, STAY_KEY } from "./game/newAddress";
import { PASSAGE_KEY } from "./game/passageRecord";
import { SESSION_KEY } from "./game/session";

const OLD = "origins-27.pages.dev";
const NEW = "origins27.com";
const CODE = "C".repeat(43);

/** Laisser passer les promesses en cours. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function withGame() {
  const world = createWorld();
  world.storageOf(OLD).setItem(SESSION_KEY, JSON.stringify(world.server.player()));
  return world;
}

describe("ce que l'entrée laisse passer sans rien faire", () => {
  it("la nouvelle adresse, sans déménagement en cours : rien, ni attente ni appel", async () => {
    const world = createWorld();
    expect(await world.visit(`https://${NEW}/?s=x#autre`)).toEqual({ kind: "opened", boot: null });
    expect(world.events).toEqual([]);
  });

  it("sans serveur (le jeu sur l'appareil seul) : rien, mais le code ne reste pas dans l'adresse", async () => {
    const world = createWorld();
    const { browser } = world.tab(`https://${NEW}/#demenagement=${CODE}`);
    expect(await settleAddress(null, browser)).toBeNull();
    expect(world.events).toEqual(["eraseHash"]);
  });

  it("le retour d'un lien par courriel à l'ancienne adresse s'y ouvre, sans rien demander", async () => {
    const world = withGame();
    for (const page of [`https://${OLD}/?code=abc`, `https://${OLD}/#error_code=otp_expired`]) {
      expect(await world.visit(page)).toEqual({ kind: "opened", boot: null });
    }
    expect(world.events).toEqual([]);
    expect(world.server.state.calls).toEqual([]);
  });
});

describe("l'ordre des choses", () => {
  it("le fragment du code est effacé avant tout appel, et l'attente se voit avant le transfert", async () => {
    const world = withGame();
    world
      .storageOf(NEW)
      .setItem(ARRIVAL_KEY, JSON.stringify({ device: "D".repeat(43), from: OLD, code: null }));
    await world.visit(`https://${NEW}/#demenagement=${CODE}`);
    expect(world.events.slice(0, 3)).toEqual(["eraseHash", "wait", "fetch"]);
  });

  it("le fragment d'un départ ou d'une empreinte est effacé lui aussi", async () => {
    const world = withGame();
    await world.visit(`https://${NEW}/#demenagement-depuis=${OLD}`);
    expect(world.events[0]).toBe("eraseHash");
  });
});

describe("rien ne fige la page", () => {
  it("un serveur muet : l'appel est coupé au bout de CALL_MS, la fenêtre bloque tout", async () => {
    const world = withGame();
    const asked = await world.visit(`https://${OLD}/`);
    const device = asked.kind === "went" ? await world.visit(asked.url) : asked;
    const arrival = device.kind === "went" ? await world.visit(device.url) : device;
    expect(arrival.kind).toBe("went");
    world.server.state.silent = true;
    const visit = world.visit(`https://${OLD}/`);
    await flush();
    world.advance(CALL_MS);
    const stuck = await visit;
    expect(stuck.kind === "opened" && stuck.boot?.view).toEqual({ kind: "unreachable" });
  });

  it("un appel qui ne rend jamais la main : au bout de SETTLE_MS, la fenêtre propose de réessayer", async () => {
    const world = withGame();
    const pending = { code: CODE, session: { access: "A", refresh: "R" } };
    world.storageOf(OLD).setItem("o27.demenagement.v1", JSON.stringify(pending));
    let reloaded = false;
    const visit = world.visit(`https://${OLD}/`, "", {
      fetch: () => new Promise<Response>(() => undefined),
      reload: () => {
        reloaded = true;
      },
    });
    await flush();
    world.advance(SETTLE_MS);
    const stuck = await visit;
    expect(stuck.kind === "opened" && stuck.boot?.view).toEqual({ kind: "unreachable" });
    // Réessayer, c'est recharger la page.
    void (stuck.kind === "opened" ? stuck.boot : null)?.retry();
    expect(reloaded).toBe(true);
  });

  it("une panne imprévue montre la fenêtre, jamais une page blanche", async () => {
    const world = createWorld();
    let reloaded = false;
    const opened = await world.visit(`https://${NEW}/#demenagement-depuis=${OLD}`, "", {
      digest: () => Promise.reject(new Error("calcul impossible")),
      reload: () => {
        reloaded = true;
      },
    });
    expect(opened.kind === "opened" && opened.boot?.view).toEqual({ kind: "unreachable" });
    void (opened.kind === "opened" ? opened.boot : null)?.retry();
    expect(reloaded).toBe(true);
  });

  it("chaque appel porte la clé du site et son jeton, et se coupe à temps", async () => {
    const seen: { url: string; init: RequestInit | undefined }[] = [];
    const timers: number[] = [];
    const post = postTo(SERVER, {
      fetch: (input, init) => {
        seen.push({ url: urlOf(input), init });
        return Promise.resolve(new Response("{}"));
      },
      later: (_, ms) => {
        timers.push(ms);
      },
    });
    await post("/functions/v1/jeu/demenagement", { reprendre: CODE }, "A1");
    await post("/auth/v1/signup", {}, null);
    expect(seen[0]?.url).toBe("https://jeu.test/functions/v1/jeu/demenagement");
    expect(seen[0]?.init?.headers).toMatchObject({
      apikey: "cle-publique",
      Authorization: "Bearer A1",
    });
    expect(seen[1]?.init?.headers).not.toHaveProperty("Authorization");
    expect(seen[0]?.init?.signal).toBeInstanceOf(AbortSignal);
    expect(timers).toEqual([CALL_MS, CALL_MS]);
  });
});

describe("un passage en cours (ADR 0237)", () => {
  const session = { access: "a", refresh: "r" };
  const keys = { x: "x", y: "y", d: "d", salt: "s" };
  const STEPS = [
    { step: "wait", secret: "s", keys, back: false, keep: null, guest: null },
    { step: "give", receipt: "r", code: "1", session, until: 0, guest: null },
    { step: "swap", secret: "s", coming: session, here: session, keep: "coming", erase: true },
    { step: "gone" },
  ];

  it.each(STEPS.flatMap((step) => [true, false].map((stays) => ({ ...step, stays }))))(
    "à l'ancienne adresse, un passage en cours retient la page : $step, reste $stays",
    async ({ stays, ...step }) => {
      const world = createWorld();
      const storage = world.storageOf(OLD);
      if (stays) storage.setItem(STAY_KEY, "1");
      storage.setItem(SESSION_KEY, "");
      storage.setItem(PASSAGE_KEY, JSON.stringify(step));
      expect(await world.visit(`https://${OLD}/`)).toEqual({ kind: "opened", boot: null });
      expect(storage.getItem(PASSAGE_KEY)).toBe(JSON.stringify(step));
      expect(world.events).toEqual([]);
      storage.setItem(PASSAGE_KEY, "");
      expect((await world.visit(`https://${OLD}/`)).kind).toBe("went");
    },
  );
});

describe("un stockage refusé", () => {
  it("à l'ancienne adresse : aucune partie n'a pu y être gardée, on part tout de suite", async () => {
    const world = createWorld();
    const refused = () => {
      throw new Error("refusé");
    };
    expect(await world.visit(`https://${OLD}/decouvrir/?s=x`, "", { storage: refused })).toEqual({
      kind: "went",
      url: `https://${NEW}/decouvrir/?s=x`,
    });
    expect(
      await world.visit(`https://${NEW}/#demenagement=${CODE}`, "", { storage: refused }),
    ).toEqual({ kind: "opened", boot: null });
    let reloaded = false;
    moveAgain({
      storage: refused,
      reload: () => {
        reloaded = true;
      },
    });
    expect(reloaded).toBe(true);
  });
});

describe("« Emporter ma partie »", () => {
  it("efface le drapeau « reste » et recharge", async () => {
    const world = withGame();
    world.storageOf(OLD).setItem(STAY_KEY, "1");
    const { browser, left } = world.tab(`https://${OLD}/`);
    moveAgain(browser);
    expect(await left).toEqual({ kind: "reloaded" });
    expect(world.storageOf(OLD).getItem(STAY_KEY)).toBe("");
  });
});
