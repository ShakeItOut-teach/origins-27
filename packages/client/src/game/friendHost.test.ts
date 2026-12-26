import { FRIEND_ARRIVALS } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { INVITED_TEXT, askHost } from "./friendHost";
import { friendsText } from "./friendsText";

describe("qui a donné le lien", () => {
  it("lit son nom et son portrait ; code inconnu, refus ou coupure : personne", async () => {
    const host = { name: "Ragophe", portrait: { figure: "tyrannosaur" }, hue: 210 };
    const ask = vi.fn(() => Promise.resolve(Response.json({ status: "done", host })));
    expect(await askHost(ask, "K7PM2Q")).toEqual(host);
    expect(ask).toHaveBeenCalledWith({ regarder: "K7PM2Q" });
    for (const answer of [
      () => Promise.resolve(Response.json({ status: "done", host: null })),
      () => Promise.resolve(new Response("", { status: 429 })),
      () => Promise.resolve(new Response("<html>")),
      () => Promise.reject(new Error("coupure")),
    ])
      expect(await askHost(answer, "K7PM2Q")).toBeNull();
  });

  it("chaque arrivée a sa phrase ; un océan plein ne promet pas d'y naître", () => {
    for (const lang of ["fr", "en"] as const)
      for (const arrival of FRIEND_ARRIVALS)
        expect(friendsText(lang, INVITED_TEXT[arrival])).not.toBe("");
    expect(friendsText("fr", INVITED_TEXT.full)).toContain("Vous naissez dans un autre.");
    expect(friendsText("fr", INVITED_TEXT.elsewhere)).toBe("vous invite");
  });
});
