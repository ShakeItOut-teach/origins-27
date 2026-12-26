import { APEX_ORGANELLES, ZONE_COUNT, applyOrder, createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { apexPath, apexReady, tournamentNote } from "./apexRace";

const LEVEL = BALANCE.apex.allBuildingsLevel;

/** La course ouverte, tout en haut des eaux, chaque organite au niveau de l'APEX, puis `patch`. */
function racer(patch: Partial<PlayerState> = {}, levels: Partial<PlayerState["organelles"]> = {}) {
  const base = createPlayer(3, 0, 1000);
  const all = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, LEVEL]));
  return {
    ...base,
    tier: BALANCE.apex.tier,
    zone: ZONE_COUNT - 1,
    ...patch,
    organelles: { ...base.organelles, ...all, ...levels },
  };
}

describe("le chemin de l'APEX : « le 20 sur 20 » (BP-04)", () => {
  it("compte les organites au niveau, sur tous ceux de la cellule", () => {
    expect(apexPath(racer())).toEqual({
      done: APEX_ORGANELLES.length,
      total: APEX_ORGANELLES.length,
      level: LEVEL,
      missing: [],
    });
    const path = apexPath(racer({}, { wall: 9, cilia: LEVEL - 1 }));
    expect(path.done).toBe(APEX_ORGANELLES.length - 2);
    // Le moins avancé d'abord, comme le dit le moteur.
    expect(path.missing).toEqual([
      { organelle: "wall", level: LEVEL },
      { organelle: "cilia", level: LEVEL },
    ]);
  });

  it("un organite qui attend sa recherche n'est pas compté au niveau", () => {
    const none = Object.fromEntries(ORGANELLE_IDS.map((id) => [id, 1]));
    expect(apexPath(racer({ troopRank: 1 }, { ...none, spliceosome: 0 })).done).toBe(0);
    for (const troopRank of [1, 2])
      expect(apexPath(racer({ troopRank }, { spliceosome: 0 })).done, String(troopRank)).toBe(
        APEX_ORGANELLES.length - 1,
      );
  });

  it("garde le chemin quand la zone retient encore le joueur", () => {
    const low = racer({ zone: ZONE_COUNT - 2 }, { wall: 9 });
    expect(apexPath(low).missing).toEqual([{ organelle: "wall", level: LEVEL }]);
  });
});

describe("prêt à partir : la pastille et le bouton (une pastille, une action possible)", () => {
  const RICH = { sugar: 1e15, bricks: 1e15, proteins: 1e15 };
  const cases: readonly [string, PlayerState][] = [
    ["tout est prêt", racer({ resources: RICH })],
    ["sans de quoi payer", racer({ resources: { sugar: 0, bricks: 1e15, proteins: 1e15 } })],
    ["un organite sous le niveau", racer({ resources: RICH }, { wall: 9 })],
    ["la zone d'en dessous", racer({ resources: RICH, zone: ZONE_COUNT - 2 })],
    ["déjà en route", racer({ resources: RICH, apex: { endsAt: 9000, place: 0 } })],
  ];

  it("dit exactement ce que le moteur ferait de l'ordre « sortir des eaux »", () => {
    for (const [name, state] of cases) {
      const engine = applyOrder(state, { type: "leaveWater" }, state.now).ok;
      expect(apexReady(state), name).toBe(engine);
    }
    // Et le cas prêt l'est vraiment : le test ne compare pas que des refus.
    expect(apexReady(racer({ resources: RICH }))).toBe(true);
  });
});

describe("le tournoi des APEX annoncé sur la fiche (ADR 0111)", () => {
  it("avant la sortie des eaux : le tournoi de la fermeture, entre les lignées sorties des eaux", () => {
    expect(tournamentNote(racer())).toBe("apex.tournamentAhead");
    expect(tournamentNote(racer({ apex: { endsAt: 5000, place: 0 } }))).toBe(
      "apex.tournamentAhead",
    );
  });

  it("sortie des eaux : ce qui y entrera, le héros seulement s'il est placé", () => {
    const landed = racer({ apex: { endsAt: 5000, place: 4 } });
    expect(tournamentNote(landed)).toBe("apex.tournamentLandedAlone");
    const heroes = {
      ...landed.heroes,
      owned: { "heros-limule": { level: 1, stars: 0, experience: 0 } },
    };
    expect(tournamentNote({ ...landed, heroes })).toBe("apex.tournamentLandedAlone");
    const led = { ...landed, heroes: { ...heroes, offense: "heros-limule" as const } };
    expect(tournamentNote(led)).toBe("apex.tournamentLanded");
  });
});
