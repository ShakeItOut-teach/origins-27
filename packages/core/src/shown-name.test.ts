import { PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  createPlayer,
  gazette,
  humanCard,
  museumPlate,
  ranking,
  readCrowd,
  readHallOfFame,
  seasonResult,
  shownName,
  speciesOf,
  tournamentEntry,
  withCrowd,
} from "./index";
import type { HumanCard, PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const NAMED = { name: "Mirtal", species: "Lycozoon abyssalis" } as const;

function player(day: number, patch: Partial<PlayerState> = {}): PlayerState {
  const now = SEASON + (day - 1) * DAY_MS + 3_600_000;
  return { ...createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 }), ...patch };
}

function card(slot: number, patch: Partial<HumanCard> = {}): HumanCard {
  return {
    slot,
    name: `Humanus ${String(slot)}`,
    hue: 120,
    tier: 9,
    zone: 1,
    scores: { power: 9_000, cell: 9_000, troops: 0, loot: 0, defense: 0, duel: 0 },
    week: 0,
    contest: 0,
    seenAt: SEASON,
    family: null,
    banner: null,
    given: 0,
    shield: 0,
    portrait: PLAIN_PORTRAIT,
    ...patch,
  };
}

const seenAs = (state: PlayerState, patch: Partial<HumanCard>): PlayerState =>
  withCrowd(state, readCrowd({ cards: [card(state.slot, patch)] }));

describe("la vitrine d'un joueur qui a choisi son nom", () => {
  it("porte son nom, et son espèce dans un champ neuf", () => {
    expect(readCrowd({ cards: [card(9, NAMED)] }).cards).toEqual([card(9, NAMED)]);
  });

  it("sans nom choisi, le champ n'existe pas ; abîmé, il est laissé sans perdre la vitrine", () => {
    for (const species of [undefined, null, "", 3, "x".repeat(61)]) {
      const [read] = readCrowd({ cards: [{ ...card(9), species }] }).cards;
      expect(read).toEqual(card(9));
      expect(read).not.toHaveProperty("species");
    }
  });

  it("la vitrine que le moteur fabrique ne porte que l'espèce : le nom vient de la base", () => {
    const shown = humanCard(player(10));
    expect(shown.name).toBe(speciesOf(player(10)).name);
    expect(shown).not.toHaveProperty("species");
  });

  it("un nom changé se voit au classement sans attendre une nouvelle visite (B-30)", () => {
    const me = player(10, { tier: 9 });
    const names = (name: string) => {
      const found = ranking(withCrowd(me, readCrowd([card(9, { ...NAMED, name })])), "power");
      return found.rows.map((row) => row.name);
    };
    expect(names("Mirtal")).toContain("Mirtal");
    const after = names("Corail");
    expect(after).toContain("Corail");
    expect(after).not.toContain("Mirtal");
  });
});

describe("son propre nom, tel que les autres le voient", () => {
  it("le nom choisi s'il y en a un, l'espèce sinon", () => {
    const me = player(10);
    expect(shownName(me)).toBe(speciesOf(me).name);
    expect(shownName(seenAs(me, NAMED))).toBe("Mirtal");
    expect(shownName(seenAs(me, { name: "Vieux nom" }))).toBe(speciesOf(me).name);
    const other = withCrowd(me, readCrowd([card(9, NAMED)]));
    expect(shownName(other)).toBe(speciesOf(me).name);
  });

  it("la Gazette nomme le joueur comme les autres le voient", () => {
    const landed = player(26, { apex: { endsAt: SEASON + 24 * DAY_MS, place: 30 } });
    expect(gazette(seenAs(landed, NAMED)).apexes.map((entry) => entry.name)).toEqual(["Mirtal"]);
  });

  it("le Muséum et les copies de fin de saison gardent l'espèce : le nom s'y ajoute à la lecture", () => {
    const over = player(27, { apex: { endsAt: SEASON + 24 * DAY_MS, place: 30 } });
    const named = seenAs(over, NAMED);
    const species = speciesOf(over).name;
    expect(museumPlate(named).name).toBe(species);
    expect(seasonResult(named).name).toBe(species);
    expect(tournamentEntry(named)?.name).toBe(species);
  });

  it("le Hall of Fame relit le nom choisi avec son espèce", () => {
    const apex = { lineage: "tyrannosaur", banner: "aby", points: 9, won: 3, rank: 1, ...NAMED };
    const line = { seasonStart: SEASON, world: 1, winner: null, champion: apex };
    expect(readHallOfFame([line])).toEqual([line]);
    const plain = { ...line, champion: { ...apex, species: 3 } };
    expect(readHallOfFame([plain])?.[0]?.champion).not.toHaveProperty("species");
  });
});
