import type { FriendNewsRead } from "@o27/data/friends-page";
import { describe, expect, it } from "vitest";
import { freshNews, shownNews } from "./friendNews";

const news = (id: number, seen: boolean): FriendNewsRead => ({
  id,
  kind: "arrived",
  name: "Ragophe",
  seen,
});

describe("les nouvelles de Vos amis", () => {
  it("toutes les neuves, puis cinq déjà lues au plus, la plus récente en haut", () => {
    const page = {
      news: [...[1, 2, 3, 4, 5, 6, 7].map((id) => news(id, true)), news(8, false), news(9, false)],
    };
    expect(shownNews(page).map(({ id }) => id)).toEqual([9, 8, 7, 6, 5, 4, 3]);
    expect(freshNews(page)).toBe(2);
  });

  it("aucune nouvelle : rien à montrer", () => {
    expect(shownNews({ news: [] })).toEqual([]);
    expect(freshNews({ news: [] })).toBe(0);
  });
});
