// Le combattant passe devant le fermier, monde après monde (ADR 0108 ; ADR 0124). Le test du
// tournoi (`tournoi.test.ts`) ne joue qu'un monde : une retouche des gènes avait fait tomber le
// grand pilleur de 85 % à 31 % des rencontres contre le présent sans qu'il échoue, parce que ce
// monde-là restait gagné. Ici, plusieurs mondes, et toutes leurs paires. Mesuré le 16/12/2026
// (journal d'équilibrage) : 16 et 16 paires sur 16 avec l'ADR 0124 (14 et 16 avec la seule règle
// du butin, sans les Porteuses du robot), 8 et 8 avant.
import { advance, seasonEndsAt, tournamentEntry, tournamentMeeting } from "@o27/core";
import type { PlayerState, TournamentEntry } from "@o27/core";
import { describe, expect, it } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_TEN_A_DAY } from "./profiles";
import type { HumanProfile } from "./profiles";

/** Les mondes des mesures du journal d'équilibrage (graines 1 à N de l'outil du tournoi). */
const WORLDS = [1, 2, 3, 4].map((n) => ({
  seed: n,
  worldSeed: 1000 + n * 7,
  slot: (n * 13) % 500,
}));

/** La partie figée à la fermeture du monde. */
function closedSeason(profile: HumanProfile, world: (typeof WORLDS)[number]): PlayerState {
  const closed: { state: PlayerState | null } = { state: null };
  simulateHuman({
    ...profile,
    ...world,
    observe: {
      dayEnd(state, day) {
        if (day === profile.days) closed.state = advance(state, seasonEndsAt(state)).state;
      },
    },
  });
  if (closed.state === null) throw new Error("saison sans fermeture");
  return closed.state;
}

/** L'entrée d'une partie figée ; « s'il était APEX » pour une partie restée dans l'eau. */
function entryOf(state: PlayerState, slot: number): TournamentEntry {
  const apex = state.apex ?? { endsAt: seasonEndsAt(state), place: 0 };
  const landed = { ...state, apex: { ...apex, place: Math.max(1, apex.place) } };
  const found = tournamentEntry(landed);
  if (found === null) throw new Error("entrée attendue");
  return { ...found, slot, landedAt: slot };
}

const raiders = WORLDS.map((w) =>
  entryOf(closedSeason({ ...HUMAN_TEN_A_DAY, raidsPerDay: 6 }, w), 1),
);
const presents = WORLDS.map((w) => entryOf(closedSeason(HUMAN_TEN_A_DAY, w), 2));
const farmers = WORLDS.map((w) =>
  entryOf(closedSeason({ ...HUMAN_TEN_A_DAY, raidsPerDay: 0 }, w), 2),
);

/** Les rencontres que le pilleur gagne, sur toutes les paires de mondes. */
function raiderWins(others: readonly TournamentEntry[]): number {
  let won = 0;
  for (const raider of raiders) {
    for (const other of others) if (tournamentMeeting(raider, other).points[0] >= 2) won++;
  }
  return won;
}

describe("le combattant passe devant le fermier, monde après monde (ADR 0108)", () => {
  it("le grand pilleur bat le présent dans la grande majorité des paires de mondes", () => {
    const pairs = raiders.length * presents.length;
    expect(raiderWins(presents) * 100).toBeGreaterThanOrEqual(pairs * 80);
  });

  it("le grand pilleur bat le récolteur dans la grande majorité des paires de mondes", () => {
    const pairs = raiders.length * farmers.length;
    expect(raiderWins(farmers) * 100).toBeGreaterThanOrEqual(pairs * 80);
  });
});
