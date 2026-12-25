import { ALLIANCE_TECH_IDS, BALANCE, BANNER_IDS, FOSSIL_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { bannerOf, techOrder } from "./banners";
import { fingerprint } from "./fingerprint.fixture";
import { fossilOfDay } from "./gazette";
import { ZONE_COUNT, rankOf, ringCells } from "./ocean";

const SLOTS = Array.from({ length: BALANCE.world.organisms }, (_, slot) => slot);

function mark(values: readonly (number | string)[]): string {
  return `${String(values.length)}:${fingerprint(values.join("|")).toString(16)}`;
}

function ordersOf(seed: number): Readonly<Record<string, unknown>> {
  const zones = Array.from({ length: ZONE_COUNT }, (_, zone) => ringCells(seed, zone));
  const banners = SLOTS.map((slot) => bannerOf(seed, slot));
  return {
    firstRanks: SLOTS.slice(0, 8).map((slot) => rankOf(seed, slot)),
    ranks: mark(SLOTS.map((slot) => rankOf(seed, slot))),
    firstCells: zones.map((cells) =>
      cells.slice(0, 2).map(({ x, y }) => `${String(x)}:${String(y)}`),
    ),
    cells: zones.map((cells) => mark(cells.flatMap(({ x, y }) => [x, y]))),
    firstBanners: banners.slice(0, 12).join(" "),
    banners: mark(banners),
    techs: BANNER_IDS.map((banner) =>
      techOrder(seed, banner)
        .slice(0, 9)
        .map((tech) => ALLIANCE_TECH_IDS.indexOf(tech))
        .join(""),
    ),
    fossils: FOSSIL_IDS.map((_, day) => FOSSIL_IDS.indexOf(fossilOfDay(seed, day + 1))).join(" "),
  };
}

const FROZEN = [
  {
    seed: 27,
    orders: {
      firstRanks: [146, 153, 20, 266, 304, 276, 347, 447],
      ranks: "500:7c743b01",
      firstCells: [
        ["-125:34", "-135:11"],
        ["55:-85", "9:-97"],
        ["12:72", "59:16"],
        ["12:-35", "-36:-33"],
      ],
      cells: ["1624:24d0dd8e", "1664:4dcbd0d2", "1232:ee079d3c", "952:cdd34d5e"],
      firstBanners: "krk mer krk lum mer nox tox mer aby aby krk tox",
      banners: "500:32625afc",
      techs: ["832601754", "013752648", "045168273", "315870426", "038645217", "624038157"],
      fossils: "19 24 13 3 10 25 12 1 17 11 22 5 7 16 9 21 23 14 0 20 26 15 2 18 8 6 4",
    },
  },
  {
    seed: 20260722,
    orders: {
      firstRanks: [225, 78, 248, 46, 360, 268, 5, 408],
      ranks: "500:9e5b2b85",
      firstCells: [
        ["116:54", "-109:-66"],
        ["-41:91", "-44:95"],
        ["47:-52", "-69:4"],
        ["8:-53", "8:53"],
      ],
      cells: ["1624:2afa8203", "1664:c455ea70", "1232:f95c69bd", "952:d7a7fc17"],
      firstBanners: "krk krk aby nox tox aby tox nox lum krk mer aby",
      banners: "500:913ae969",
      techs: ["482150376", "163084275", "184536702", "173504286", "716850234", "324106785"],
      fossils: "24 17 2 10 0 6 23 22 3 25 18 5 26 1 12 16 9 21 13 15 8 20 11 14 4 7 19",
    },
  },
  {
    seed: 4294967281,
    orders: {
      firstRanks: [437, 69, 418, 253, 147, 14, 343, 442],
      ranks: "500:f7307133",
      firstCells: [
        ["79:-100", "115:15"],
        ["96:19", "4:-89"],
        ["-80:15", "-51:-41"],
        ["33:33", "-43:-16"],
      ],
      cells: ["1624:836e20ee", "1664:a8cb42b9", "1232:1f5ecc24", "952:2088e7b9"],
      firstBanners: "aby nox tox lum mer mer tox nox mer krk tox nox",
      banners: "500:d99a9b15",
      techs: ["046218753", "123768450", "507316842", "183507246", "786541230", "872540361"],
      fossils: "26 2 13 15 18 22 12 25 8 7 3 21 0 19 14 17 24 10 9 16 1 20 6 5 23 11 4",
    },
  },
];

describe("les ordres tirés d'une graine ne bougent jamais en pleine saison", () => {
  it.each(FROZEN)(
    "graine $seed : cases, rangs, bannières, technologies et fossiles",
    ({ seed, orders }) => {
      expect(ordersOf(seed)).toEqual(orders);
    },
  );

  it.each(FROZEN)(
    "graine $seed : les deux recherches venues ensuite ferment la marche",
    (world) => {
      for (const banner of BANNER_IDS) {
        const order = techOrder(world.seed, banner);
        expect(order.slice(9)).toEqual(["donations", "helping"]);
        expect(new Set(order).size).toBe(ALLIANCE_TECH_IDS.length);
      }
    },
  );
});
