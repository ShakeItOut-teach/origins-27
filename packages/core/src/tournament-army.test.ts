// L'armée figée d'un APEX, à dessiner (ADR 0116 : « quand un APEX est dans l'armée, les cellules
// filles deviennent 2x plus petites ») : sa lignée, ses cellules filles par sorte avec leur rang
// et leur nombre, et son héros. Rien d'autre : ni force, ni bonus, ni branches.
import { BALANCE, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { apexArmy } from "./tournament-army";
import { tournamentEntry } from "./tournament-entry";
import { tournamentLead } from "./tournament-units";
import { apexPlayer, entry } from "./tournament.fixture";

describe("l'armée figée d'un APEX", () => {
  it("dit sa lignée et ses cellules filles par sorte, dans l'ordre des sortes, sans les absentes", () => {
    const army = apexArmy(
      entry(4, { lineage: "pterosaur", troops: partyOf({ guardian: 7, hunter: 120 }), hero: null }),
    );
    expect(army).toEqual({
      lineage: "pterosaur",
      cells: [
        { troop: "hunter", rank: BALANCE.troops.hunter.rank, count: 120 },
        { troop: "guardian", rank: BALANCE.troops.guardian.rank, count: 7 },
      ],
      hero: null,
      companion: null,
    });
    expect(TROOP_IDS.indexOf("hunter")).toBeLessThan(TROOP_IDS.indexOf("guardian"));
  });

  it("ne dit rien d'autre que ce qui se dessine", () => {
    const army = apexArmy(entry(4, { hero: { attack: 3, defense: 4 } }));
    expect(Object.keys(army).sort()).toEqual(["cells", "companion", "hero", "lineage"]);
    const text = JSON.stringify(army);
    for (const word of [
      "attack",
      "defense",
      "Percent",
      "paths",
      "wall",
      "slot",
      "landedAt",
      "troops",
    ]) {
      expect(text).not.toContain(word);
    }
  });

  it("son héros est celui gardé à la fermeture ; une entrée d'avant ne dit pas lequel (B-20)", () => {
    const base = apexPlayer();
    const kept = tournamentEntry({
      ...base,
      heroes: {
        ...base.heroes,
        owned: { "heros-limule": { level: 2, stars: 1, absorbed: 0 } },
        offense: "heros-limule",
      },
    });
    if (kept === null) throw new Error("pas d'entrée");
    expect(apexArmy(kept).hero).toEqual({ id: "heros-limule" });
    const older = Object.fromEntries(Object.entries(kept).filter(([key]) => key !== "heroId"));
    expect(apexArmy({ ...entry(kept.slot), ...older, hero: kept.hero }).hero).toEqual({ id: null });
  });

  it("sans héros placé, aucun héros ; un site d'avant lit toujours son champ, vide (C-16)", () => {
    const kept = tournamentEntry(apexPlayer());
    if (kept === null) throw new Error("pas d'entrée");
    expect(tournamentLead(apexPlayer()).unit).toBeNull();
    expect(apexArmy(kept)).toMatchObject({ hero: null, companion: null });
  });
});
