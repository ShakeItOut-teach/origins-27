import { createPlayer, playerScore, troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { RankingId, TroopId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { atRank } from "./leagueRank.fixture";
import { pointEntries, shareEntries, troopPoints } from "./pointsLegend";
import { formatCount } from "./text";

const START = 1_800_000_000_000;
const cell = createPlayer(7, START, START, { worldSeed: 27, slot: 4 });
const gained = (more: Partial<PlayerState>, category: "power" | "cell"): number =>
  playerScore({ ...cell, ...more }, category) - playerScore(cell, category);
const strong: PlayerState = { ...atRank(1), troopRank: 5 };
const marks = (category: RankingId): (string | undefined)[] =>
  pointEntries(strong, "fr", category).map(({ mark }) => mark);

describe("ce qui donne des points, dit par le « ? » (ADR 0263)", () => {
  it.each(["power", "cell"] as const)("%s : chaque nombre écrit est celui du moteur", (id) => {
    const { organelles, evolutions, mutations, zone } = cell;
    const steps = [
      gained({ organelles: { ...organelles, nucleus: organelles.nucleus + 1 } }, id),
      gained({ mutations: [...mutations, "thermophile"] as PlayerState["mutations"] }, id),
      gained({ evolutions: { ...evolutions, ferocity: evolutions.ferocity + 1 } }, id),
      gained({ zone: zone + 1 }, id),
    ];
    expect(marks(id).slice(0, 4)).toEqual(steps.map((step) => `+${String(step)}`));
  });

  it.each([
    [5, ["organelle", "gene"]],
    [6, ["organelle", "gene", "zone"]],
    [7, ["organelle", "gene", "evolution", "zone"]],
  ])("au palier %i, rien de ce qui n'est pas encore ouvert (F-03)", (tier, ids) => {
    const shown = pointEntries({ ...strong, tier }, "fr", "cell").map(({ id }) => id);
    expect(shown).toEqual(ids);
  });

  it("une cellule fille vaut exactement ce que le moteur compte", () => {
    for (const id of TROOP_IDS) {
      const more = { ...cell, troops: { ...cell.troops, [id]: cell.troops[id] + 2 } };
      expect(playerScore(more, "troops") - playerScore(cell, "troops")).toBe(2 * troopPoints(id));
    }
  });

  it("les cellules filles montrées sont celles que l'on connaît, de la moins à la plus forte", () => {
    const state = strong;
    const known = TROOP_IDS.filter((id) => troopShown(state, id));
    const shown = pointEntries(state, "fr", "troops").map(({ id }) => id.replace("troop-", ""));
    expect(new Set(shown)).toEqual(new Set(known));
    const points = shown.map((id) => troopPoints(id as TroopId));
    expect(points).toEqual([...points].sort((a, b) => a - b));
    const written = (n = 0): string => `+${String(n).replace(".", ",")}`;
    expect(points[0]).toBeLessThan(points.at(-1) ?? 0);
    expect(marks("power").at(-1)).toBe(`${written(points[0])} à ${written(points.at(-1))}`);
  });

  it("une cellule fille a un type, jamais une espèce (G-34)", () => {
    const said = (["fr", "en"] as const).map(
      (lang) => pointEntries(strong, lang, "power").at(-1)?.text,
    );
    expect(said).toEqual([
      "par cellule fille, selon son type",
      "per daughter cell, depending on its type",
    ]);
  });

  it.each(["loot", "defense", "duel"] as const)("%s : un point par fait", (id) => {
    expect(marks(id)).toEqual(["+1"]);
  });

  it("un demi-point s'écrit dans la langue du joueur", () => {
    const state: PlayerState = { ...strong, zone: 5 };
    const known = TROOP_IDS.filter((troop) => troopShown(state, troop)).map(troopPoints);
    const half = known.find((points) => !Number.isInteger(points)) ?? 0;
    const written = (lang: "fr" | "en") =>
      pointEntries(state, lang, "troops").map(({ mark }) => mark);
    expect(half).toBeGreaterThan(0);
    expect(written("fr")).toContain(`+${String(half).replace(".", ",")}`);
    expect(written("en")).toContain(`+${String(half)}`);
  });

  it("les deux parts font ensemble la puissance affichée", () => {
    const state = atRank(1);
    const parts = shareEntries(state, "fr").map(({ mark }) =>
      Number((mark ?? "").replace(/\D/g, "")),
    );
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(playerScore(state, "power"));
    expect(shareEntries(state, "fr")[0]?.mark).toBe(formatCount(playerScore(state, "cell"), "fr"));
  });
});
