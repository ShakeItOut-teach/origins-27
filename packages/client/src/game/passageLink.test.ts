import { describe, expect, it } from "vitest";
import { BACK, askLink, openPage, shelf, twoGames } from "./keptServer.fixture";
import { PASSAGE_KEY, passageStart, readPassage } from "./passageRecord";
import { LINK_KEY, LINK_LIFETIME_MS, SESSION_KEY } from "./session";

const EXPIRED = { address: { search: "?error_code=otp_expired", hash: "" } };

async function away() {
  const { server, storage } = twoGames();
  await askLink(server, storage);
  storage.setItem(SESSION_KEY, "");
  storage.setItem(PASSAGE_KEY, '{"step":"gone"}');
  const dead: string[] = [];
  const open = (from: { readonly address?: { search: string; hash: string } } = BACK) =>
    openPage(server, storage, {
      ...from,
      onDeadLink: () => {
        dead.push("nettoyée, rechargée");
      },
    });
  return { server, storage, dead, open };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("un lien par courriel après un départ (ADR 0237)", () => {
  it("un lien qui s'ouvre joue sa partie, et l'écran du départ s'en va", async () => {
    const { server, storage, dead, open } = await away();
    expect(passageStart(storage, { newApp: false, link: "code" })).toBeNull();
    const page = open();
    expect(await page.link).toBe("opened");
    await page.fetchState();
    expect(server.playerIn(storage, SESSION_KEY)).toBe("B");
    expect(readPassage(storage)).toBeNull();
    expect(dead).toEqual([]);
  });

  it.each([
    ["inconnu", {}, BACK],
    ["périmé", { asked: -LINK_LIFETIME_MS }, BACK],
    ["demandé ailleurs", { forgotten: true }, BACK],
    ["refusé", {}, EXPIRED],
  ] as const)(
    "un lien qui n'ouvre rien ne crée pas de compte après un départ : %s",
    async (_, how, from) => {
      const { server, storage, dead, open } = await away();
      if ("asked" in how) {
        const pending = JSON.parse(storage.getItem(LINK_KEY) ?? "{}") as Record<string, unknown>;
        storage.setItem(LINK_KEY, JSON.stringify({ ...pending, askedAt: how.asked }));
      }
      if ("forgotten" in how) storage.setItem(LINK_KEY, "");
      if (Object.keys(how).length === 0) server.cuts.set("pkce", 400);
      const page = open(from);
      void page.fetchState();
      void page.account.whoAmI();
      await settled();
      expect(dead).toEqual(["nettoyée, rechargée"]);
      expect(server.sentTo("signup")).toEqual([]);
      expect(server.sentTo("/jeu/")).toEqual([]);
      expect(storage.getItem(PASSAGE_KEY)).toBe('{"step":"gone"}');
    },
  );

  it("une panne garde l'adresse pour réessayer, et ne crée pas de compte non plus", async () => {
    const { server, storage, dead, open } = await away();
    server.cuts.set("pkce", 500);
    const page = open();
    expect(await page.link).toBe("failed");
    await expect(page.fetchState()).rejects.toThrow();
    expect(dead).toEqual([]);
    expect(server.sentTo("signup")).toEqual([]);
    expect(storage.getItem(PASSAGE_KEY)).toBe('{"step":"gone"}');
    server.cuts.clear();
    expect(await open().link).toBe("opened");
    expect(readPassage(storage)).toBeNull();
  });

  it("un appareil plein ne perd ni le départ ni le lien", async () => {
    const { storage, open } = await away();
    storage.refuses.add(SESSION_KEY);
    expect(await open().link).toBe("failed");
    expect(readPassage(storage)?.step).toBe("gone");
  });

  it("sans départ, un lien mort laisse le jeu s'ouvrir comme avant", async () => {
    const { server, storage, dead, open } = await away();
    storage.setItem(PASSAGE_KEY, "");
    const page = open(EXPIRED);
    expect(await page.link).toBe("expired");
    await page.fetchState();
    expect(dead).toEqual([]);
    expect(server.sentTo("signup")).toHaveLength(1);
    const blank = openPage(server, shelf(), {});
    await blank.fetchState();
    expect(server.sentTo("signup")).toHaveLength(2);
  });
});
