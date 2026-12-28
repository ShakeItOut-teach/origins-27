import { describe, expect, it, vi } from "vitest";
import { createApi } from "./api";

/**
 * Les morceaux chargés à la demande par `api.ts` (l'échange du lien, le compte) ne se
 * téléchargent pas : aucune promesse ne reste rejetée sans suite, et le joueur garde son jeu.
 */
vi.mock("./link", () => {
  throw new Error("morceau introuvable");
});
vi.mock("./accountLinks", () => {
  throw new Error("morceau introuvable");
});

const ANON = JSON.stringify({ access: "anon", refresh: "Ranon" });

function page(search: string) {
  const items = new Map([["o27.session.v1", ANON]]);
  const calls: string[] = [];
  const fetchLike = ((input: RequestInfo | URL) => {
    calls.push(typeof input === "string" ? input : "?");
    return Promise.resolve(new Response("{}", { status: 500 }));
  }) as typeof fetch;
  const api = createApi({
    former: false,
    url: "https://serveur.test",
    key: "k",
    fetch: fetchLike,
    storage: {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => {
        items.set(key, value);
      },
    },
    now: () => 0,
    address: { search, hash: "" },
  });
  return { api, items, calls };
}

describe("un morceau chargé à la demande qui ne vient pas", () => {
  it("l'échange du lien : « le lien ne s'est pas ouvert », la session ne change pas", async () => {
    const { api, items } = page("?code=CODE-1");
    expect(await api.link).toBe("failed");
    expect(items.get("o27.session.v1")).toBe(ANON);
  });

  it("le compte : chaque demande échoue franchement, rien ne part", async () => {
    const { api, calls } = page("");
    await expect(api.account.whoAmI()).rejects.toThrow();
    await expect(api.account.linkEmail("ada@exemple.test", "https://jeu.test")).rejects.toThrow();
    await expect(api.account.recover("ada@exemple.test", "https://jeu.test")).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});
