import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Banners from "./banners";
import { bannerOf } from "./banners";
import { DAY_MS, createPlayer, ranking, withCrowd } from "./index";

vi.mock("./banners", async (load) => {
  const real = await load<typeof Banners>();
  return { ...real, bannerOf: vi.fn(real.bannerOf) };
});

const SEASON = 1_800_000_000_000;
const state = createPlayer(7, SEASON, SEASON + 5 * DAY_MS, { worldSeed: 27, slot: 4 });

describe("la mémoire du classement (F-16)", () => {
  beforeEach(() => {
    ranking(state, "loot");
    ranking(state, "power");
    vi.mocked(bannerOf).mockClear();
  });

  it("deux catégories lues tour à tour ne se recalculent pas", () => {
    ranking(state, "loot");
    ranking(state, "power");
    expect(bannerOf).not.toHaveBeenCalled();
  });

  it("un autre jour, une autre place, un autre monde ou une autre foule se recalculent", () => {
    for (const other of [
      { ...state, now: state.now + DAY_MS },
      { ...state, slot: 5 },
      { ...state, worldSeed: 28 },
      withCrowd(state, { cards: [] }),
    ]) {
      vi.mocked(bannerOf).mockClear();
      ranking(other, "power");
      expect(bannerOf).toHaveBeenCalled();
    }
  });
});
