import { describe, expect, it } from "vitest";
import {
  FRIEND_KEY,
  forgetFriend,
  friendAddress,
  friendCodeOf,
  friendUrl,
  keepFriend,
  keptFriend,
} from "./friendLink";
import { homeUrl } from "./newAddress";

function shelf(first: Readonly<Record<string, string>> = {}) {
  const kept = new Map(Object.entries(first));
  return {
    kept,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => {
      kept.set(key, value);
    },
  };
}
const broken = {
  getItem: () => {
    throw new Error("bloqué");
  },
  setItem: () => {
    throw new Error("plein");
  },
};

describe("le lien d'ami sur l'appareil (spécification, 9.3)", () => {
  it("lit le code de l'adresse, l'en retire et garde le reste", () => {
    expect(friendAddress("?ami=k7pm2q&s=discord")).toEqual({
      given: true,
      code: "K7PM2Q",
      search: "?s=discord",
    });
    expect(friendAddress("?ami=K7PM2Q").search).toBe("");
    expect(friendAddress("?s=discord")).toEqual({
      given: false,
      code: null,
      search: "?s=discord",
    });
  });

  it.each(["", "K7PM2", "K7PM2QQ", "K7PM20", "<b>K7P", "K7 M2Q"])(
    "un code abîmé (« %s ») part de l'adresse sans être gardé",
    (code) => {
      const read = friendAddress(`?ami=${encodeURIComponent(code)}`);
      expect(read).toEqual({ given: true, code: null, search: "" });
    },
  );

  it("passe par l'ancienne adresse sans se perdre (ADR 0132)", () => {
    const home = new URL(
      homeUrl(
        { hostname: "origins-27.pages.dev", pathname: "/", search: "?ami=K7PM2Q", hash: "" },
        "",
      ),
    );
    expect(home.origin).toBe("https://origins27.com");
    expect(friendAddress(home.search).code).toBe("K7PM2Q");
    expect(friendUrl("K7PM2Q")).toBe("https://origins27.com/?ami=K7PM2Q");
  });

  it("range le code sous sa clé et ne touche à rien d'autre, puis l'oublie (F-06, F-19)", () => {
    const device = shelf({ "o27.session.v1": "la session" });
    expect(keepFriend(device, "K7PM2Q")).toBe(true);
    expect(device.kept.get(FRIEND_KEY)).toBe("K7PM2Q");
    expect(keptFriend(device)).toBe("K7PM2Q");
    forgetFriend(device);
    expect(keptFriend(device)).toBeNull();
    expect(device.kept.get("o27.session.v1")).toBe("la session");
  });

  it("une valeur abîmée ou un stockage bloqué : comme s'il n'y avait pas d'ami", () => {
    expect(keptFriend(shelf({ [FRIEND_KEY]: "{}" }))).toBeNull();
    expect(keptFriend(broken)).toBeNull();
    expect(keepFriend(broken, "K7PM2Q")).toBe(false);
    expect(() => {
      forgetFriend(broken);
    }).not.toThrow();
    expect(friendCodeOf(null)).toBeNull();
  });
});
