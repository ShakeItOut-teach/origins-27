// L'armée figée d'un APEX, à dessiner (ADR 0116 : « quand un APEX est dans l'armée, les cellules
// filles deviennent 2x plus petites ») : sa lignée, ses cellules filles par sorte avec leur rang
// et leur nombre, son héros et sa forme. Rien d'autre : ni force, ni bonus, ni branches.
import { BALANCE, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { companionForm } from "./companion";
import { partyOf } from "./hunt";
import { apexArmy } from "./tournament-army";
import { heroUnit, tournamentEntry } from "./tournament-entry";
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
      companion: null,
    });
    expect(TROOP_IDS.indexOf("hunter")).toBeLessThan(TROOP_IDS.indexOf("guardian"));
  });

  it("ne dit rien d'autre que ce qui se dessine", () => {
    const army = apexArmy(entry(4, { hero: { attack: 3, defense: 4 } }));
    expect(Object.keys(army).sort()).toEqual(["cells", "companion", "lineage"]);
    const text = JSON.stringify(army);
    for (const word of [
      "attack",
      "defense",
      "Percent",
      "paths",
      "wall",
      "slot",
      "landedAt",
      "hero",
      "troops",
    ]) {
      expect(text).not.toContain(word);
    }
  });

  it("son héros a la forme gardée à la fermeture ; une entrée d'avant n'en a pas", () => {
    const state = apexPlayer({
      companion: {
        species: 0,
        genes: { metabolism: 0, predation: 5, mobility: 0, resilience: 0 },
      },
    });
    const kept = tournamentEntry(state);
    if (kept === null || state.companion === null) throw new Error("pas d'entrée");
    expect(kept.heroForm).toEqual(companionForm(state.companion));
    expect(apexArmy(kept).companion).toEqual({ form: companionForm(state.companion) });
    // Une entrée écrite avant que la forme ne soit gardée : le héros est là, sa forme inconnue.
    const older = Object.fromEntries(Object.entries(kept).filter(([key]) => key !== "heroForm"));
    expect(apexArmy({ ...entry(kept.slot), ...older, hero: kept.hero }).companion).toEqual({
      form: null,
    });
  });

  it("sans compagnon, ni héros ni forme", () => {
    const state = apexPlayer({ companion: null });
    const kept = tournamentEntry(state);
    if (kept === null) throw new Error("pas d'entrée");
    expect(heroUnit(state)).toBeNull();
    expect("heroForm" in kept).toBe(false);
    expect(apexArmy(kept).companion).toBeNull();
  });
});
