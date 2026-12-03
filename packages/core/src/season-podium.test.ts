// Le décompte d'un monde à la fermeture (R-139, tâche A4 ; spécification fin de saison, parties
// 4.3, 6.2 et 7) : le rang de chacun dans son monde, et les lignes de ce monde qui peuvent monter
// sur le podium de la saison. Aucun hasard (ADR 0018) : les égalités sont départagées par la clé.
import { APEX_LINEAGES, RANKING_IDS, SEASON_CLOSING } from "@o27/data";
import type { ApexLineage, BannerId, RankingId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { bannerKey, PODIUM_KINDS, worldTally } from "./index";
import type { CountedPlayer, SeasonResult } from "./index";

const NO_SCORES = Object.fromEntries(RANKING_IDS.map((id) => [id, 0])) as Record<RankingId, number>;

interface Shape {
  readonly key: string;
  readonly world?: number;
  readonly banner?: BannerId | null;
  readonly landed?: boolean;
  readonly lineage?: ApexLineage;
  readonly scores?: Partial<Record<RankingId, number>>;
}

function result(shape: Shape, slot: number): SeasonResult {
  const landed = shape.landed ?? false;
  return {
    name: `Espèce ${String(slot)}`,
    slot,
    banner: shape.banner ?? null,
    landed,
    landedDay: landed ? 22 : null,
    lineage: shape.lineage ?? "tyrannosaur",
    families: [],
    mutations: [],
    zone: 3,
    nucleus: 5,
    scores: { ...NO_SCORES, ...shape.scores },
    kills: slot,
  };
}

/** Des joueurs d'un monde ; la clé est donnée telle que la base la garde. */
function players(shapes: readonly Shape[]): CountedPlayer[] {
  return shapes.map((shape, index) => ({
    player: `joueur-${String(index)}`,
    world: shape.world ?? 1,
    key: shape.key,
    result: result(shape, index),
  }));
}

describe("le rang dans son monde", () => {
  it("suit la clé de classement, la plus grande d'abord ; deux joueurs n'ont jamais le même rang", () => {
    const tally = worldTally(players([{ key: "0200" }, { key: "1100" }, { key: "0900" }]));
    expect(tally.ranks).toEqual([
      { player: "joueur-1", rank: 1 },
      { player: "joueur-2", rank: 2 },
      { player: "joueur-0", rank: 3 },
    ]);
  });

  it("le même décompte quel que soit l'ordre où la base rend les joueurs", () => {
    const shapes: Shape[] = [
      { key: "0300", banner: "aby", scores: { power: 5, cell: 2 } },
      { key: "1200", banner: "krk", landed: true, scores: { power: 9, loot: 4 } },
      { key: "1100", banner: "aby", landed: true, lineage: "pterosaur", scores: { power: 8 } },
    ];
    const once = worldTally(players(shapes));
    const reversed = worldTally(players(shapes).reverse());
    expect(reversed).toEqual(once);
  });

  it("un monde sans partie figée ne donne rien", () => {
    expect(worldTally([])).toEqual({ ranks: [], lines: [], lineages: [] });
  });
});

describe("les bannières du monde", () => {
  it("les trois premières par la puissance additionnée de leurs humains, sans les sans-bannière", () => {
    const tally = worldTally(
      players([
        { key: "01", banner: "aby", scores: { power: 10 } },
        { key: "02", banner: "aby", scores: { power: 10 } },
        { key: "03", banner: "krk", scores: { power: 30 } },
        { key: "04", banner: "mer", scores: { power: 5 } },
        { key: "05", banner: "tox", scores: { power: 1 } },
        { key: "06", banner: null, scores: { power: 99 } },
      ]),
    );
    const banners = tally.lines.filter((line) => line.kind === "banner");
    expect(banners.map((line) => line.entry)).toEqual([
      { banner: "krk", world: 1, humans: 1, power: 30, lineage: "tyrannosaur" },
      { banner: "aby", world: 1, humans: 2, power: 20, lineage: "tyrannosaur" },
      { banner: "mer", world: 1, humans: 1, power: 5, lineage: "tyrannosaur" },
    ]);
    expect(banners).toHaveLength(SEASON_CLOSING.podiumBanners);
  });

  it("à égalité de puissance : le plus de membres, puis le monde, puis l'ordre des bannières", () => {
    expect(bannerKey(20, 2, 1, "nox") > bannerKey(20, 1, 1, "aby")).toBe(true);
    expect(bannerKey(20, 2, 1, "nox") > bannerKey(20, 2, 2, "aby")).toBe(true);
    expect(bannerKey(20, 2, 1, "aby") > bannerKey(20, 2, 1, "krk")).toBe(true);
    expect(bannerKey(21, 1, 9, "nox") > bannerKey(20, 9, 1, "aby")).toBe(true);
  });

  it("la lignée la plus fréquente chez ses membres ; à égalité, l'ordre des lignées", () => {
    const tally = worldTally(
      players([
        { key: "01", banner: "aby", lineage: "pterosaur" },
        { key: "02", banner: "aby", lineage: "brachiosaur" },
        { key: "03", banner: "krk", lineage: "pterosaur" },
        { key: "04", banner: "krk", lineage: "pterosaur" },
        { key: "05", banner: "krk", lineage: "brachiosaur" },
      ]),
    );
    const lineages = tally.lines
      .filter((line) => line.kind === "banner")
      .map((line) => ("banner" in line.entry ? [line.entry.banner, line.entry.lineage] : null));
    expect(lineages).toEqual([
      ["krk", "pterosaur"],
      ["aby", "brachiosaur"],
    ]);
  });

  it("toutes les clés de bannière ont la même longueur, en chiffres seulement", () => {
    const keys = [bannerKey(0, 0, 1, "aby"), bannerKey(Number.MAX_SAFE_INTEGER, 500, 999, "nox")];
    for (const key of keys) expect(key).toMatch(/^[0-9]+$/);
    expect(new Set(keys.map((key) => key.length)).size).toBe(1);
  });
});

describe("le premier du monde dans chacune des cinq autres catégories", () => {
  it("le plus haut score ; à égalité, la clé de la saison départage", () => {
    const tally = worldTally(
      players([
        { key: "0100", scores: { cell: 7, loot: 3 } },
        { key: "0900", scores: { cell: 7, loot: 1 } },
        { key: "0500", scores: { cell: 2, loot: 4 } },
      ]),
    );
    const first = (kind: string) => tally.lines.find((line) => line.kind === kind)?.entry;
    expect(first("first:cell")).toMatchObject({ world: 1, result: { slot: 1 } });
    expect(first("first:loot")).toMatchObject({ world: 1, result: { slot: 2 } });
    expect(first("first:power")).toBeUndefined();
    const kinds = tally.lines.filter((line) => line.kind.startsWith("first:")).map((l) => l.kind);
    expect(kinds).toEqual([
      "first:cell",
      "first:troops",
      "first:loot",
      "first:defense",
      "first:duel",
    ]);
  });
});

describe("l'APEX de chaque lignée (ADR 0056 : « Un par lignée »)", () => {
  it("le plus puissant de chaque lignée sortie des eaux ; une lignée sans sorti des eaux n'a pas de place", () => {
    const tally = worldTally(
      players([
        { key: "1900", landed: true, lineage: "pterosaur" },
        { key: "1950", landed: true, lineage: "pterosaur" },
        { key: "1500", landed: true, lineage: "brachiosaur" },
        { key: "0990", landed: false, lineage: "ankylosaur" },
      ]),
    );
    const apex = tally.lines.filter((line) => line.kind.startsWith("apex:"));
    expect(apex.map((line) => [line.kind, line.key])).toEqual([
      ["apex:brachiosaur", "1500"],
      ["apex:pterosaur", "1950"],
    ]);
    expect(apex[1]?.entry).toMatchObject({ world: 1, result: { slot: 1, landed: true } });
  });

  it("le compte des lignées sorties des eaux dans ce monde", () => {
    const tally = worldTally(
      players([
        { key: "19", landed: true, lineage: "pterosaur" },
        { key: "18", landed: true, lineage: "pterosaur" },
        { key: "17", landed: true, lineage: "earlyBird" },
        { key: "09", landed: false, lineage: "earlyBird" },
      ]),
    );
    expect(tally.lineages).toEqual([
      { lineage: "pterosaur", count: 2 },
      { lineage: "earlyBird", count: 1 },
    ]);
  });
});

describe("ce que le podium de la saison lit", () => {
  it("trois bannières, le premier de cinq catégories, l'APEX de chaque lignée", () => {
    expect(PODIUM_KINDS).toEqual([
      { kind: "banner", count: SEASON_CLOSING.podiumBanners },
      ...RANKING_IDS.filter((id) => id !== "power").map((id) => ({
        kind: `first:${id}`,
        count: 1,
      })),
      ...APEX_LINEAGES.map((lineage) => ({ kind: `apex:${lineage}`, count: 1 })),
    ]);
  });

  it("un monde n'écrit jamais plus de lignes que le podium n'en lit", () => {
    const many = players(
      APEX_LINEAGES.flatMap((lineage, index) => [
        { key: `1${String(index)}0`, landed: true, lineage, banner: "aby" as const },
        { key: `1${String(index)}1`, landed: true, lineage, banner: "krk" as const },
        { key: `0${String(index)}2`, banner: "mer" as const },
        { key: `0${String(index)}3`, banner: "tox" as const },
      ]),
    );
    const tally = worldTally(many);
    const most = PODIUM_KINDS.reduce((sum, kind) => sum + kind.count, 0);
    expect(tally.lines.length).toBeLessThanOrEqual(most);
    for (const { kind, count } of PODIUM_KINDS) {
      expect(tally.lines.filter((line) => line.kind === kind).length).toBeLessThanOrEqual(count);
    }
  });
});
