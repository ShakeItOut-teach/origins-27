// Le Hall of Fame d'un monde et sa mesure (ADR 0111, décisions 5 et 13 ; spécification du tournoi,
// parties 11 et 12) : la bannière gagnante avec ses APEX humains, le meilleur APEX humain, et les
// chiffres pour l'équilibrage. Ni place ni instant de personne : ce qui reste pour toujours.
import { describe, expect, it } from "vitest";
import { partyOf } from "./hunt";
import { WORLD_PLACES } from "./places";
import { crowded, entry } from "./tournament.fixture";
import { readTournamentFame, tournamentFame, tournamentMeasure } from "./tournament-fame";
import { worldTournament } from "./tournament-world";

const strong = (slot: number, more = {}) =>
  entry(slot, { troops: partyOf({ hunter: 3000 + slot * 10 }), ...more });

describe("le Hall of Fame d'un monde", () => {
  it("garde la bannière gagnante, ses APEX humains par rang, et le meilleur APEX", () => {
    const world = worldTournament(
      crowded([
        strong(1, { banner: "aby", name: "Velum", lineage: "tyrannosaur" }),
        strong(2, { banner: "aby", name: "Corail" }),
        entry(3, { banner: "krk" }),
        strong(4, { banner: null, name: "Solitaire" }),
      ]),
    );
    const fame = tournamentFame(world);
    expect(fame.winner?.banner).toBe("aby");
    expect(fame.winner?.points).toBe(world.winner?.points);
    expect(fame.winner?.members.map((one) => one.name)).toEqual(
      world.standings.filter((row) => row.banner === "aby").map((row) => row.name),
    );
    expect(fame.champion).toEqual({
      name: world.champion?.name,
      lineage: world.champion?.lineage,
      banner: world.champion?.banner,
      points: world.champion?.points,
      won: world.champion?.won,
      rank: 1,
    });
    expect(fame.apexes).toEqual({ humans: 4, simulated: 0 });
  });

  it("sans alliance au tournoi, pas de bannière gagnante ; sans APEX humain, pas de meilleur", () => {
    const alone = tournamentFame(worldTournament(crowded([entry(1), entry(2)])));
    expect(alone.winner).toBeNull();
    expect(alone.champion?.rank).toBe(1);
    const empty = tournamentFame(worldTournament(crowded([])));
    expect(empty).toEqual({ winner: null, champion: null, apexes: { humans: 0, simulated: 0 } });
  });

  it("ne garde ni place ni instant (ce qui reste pour toujours, règle C-09)", () => {
    const world = worldTournament(crowded([strong(7, { banner: "nox", landedAt: 123_456 })]));
    const text = JSON.stringify(tournamentFame(world));
    expect(text).not.toContain("slot");
    expect(text).not.toContain("landedAt");
    expect(text).not.toContain("123456");
  });

  it("un organisme simulé n'y entre jamais", () => {
    const world = worldTournament({
      entries: [entry(499, { banner: "lum" })],
      worldSeed: 27,
      seasonStart: 0,
      humanSlots: [499],
    });
    const fame = tournamentFame(world);
    expect(fame.champion?.name).toBe("Espèce 499");
    expect(fame.winner?.members.map((one) => one.name)).toEqual(["Espèce 499"]);
    expect(fame.apexes.simulated).toBe(world.standings.length - 1);
  });
});

describe("un océan de cinq cent dix joueurs", () => {
  const everyone = Array.from({ length: WORLD_PLACES }, (_, slot) => slot);
  const full = worldTournament({
    entries: everyone.map((slot) => entry(slot, { banner: "aby" })),
    worldSeed: 27,
    seasonStart: 0,
    humanSlots: everyone,
  });

  it("les dix invités y jouent comme les autres, et personne d'autre", () => {
    expect(full.standings).toHaveLength(510);
    expect(full.standings.every((row) => row.human)).toBe(true);
    expect(full.meetings).toBe((510 * 509) / 2);
  });

  it("son Hall of Fame se relit entier ; un membre de plus, il est refusé (C-01)", () => {
    const fame = tournamentFame(full);
    expect(fame.winner?.members).toHaveLength(510);
    expect(readTournamentFame(JSON.parse(JSON.stringify(fame)))).toEqual(fame);
    const { winner } = fame;
    if (winner === null) throw new Error("bannière attendue");
    const crowdedBanner = {
      ...winner,
      members: [...winner.members, ...winner.members.slice(0, 1)],
    };
    expect(readTournamentFame({ ...fame, winner: crowdedBanner })).toBeNull();
  });
});

describe("la mesure du tournoi d'un monde (règle C-17)", () => {
  it("compte les APEX, les rencontres, l'écart du vainqueur et les lignées", () => {
    const world = worldTournament(
      crowded([
        strong(1, { banner: "aby", lineage: "tyrannosaur" }),
        entry(2, { banner: "krk" }),
        entry(3, { banner: null }),
        entry(4, { banner: "krk", lineage: "tyrannosaur" }),
      ]),
    );
    const measure = tournamentMeasure(world);
    const aby = world.banners.find((row) => row.banner === "aby")?.points ?? 0;
    const krk = world.banners.find((row) => row.banner === "krk")?.points ?? 0;
    expect(measure).toMatchObject({
      humans: 4,
      simulated: 0,
      simulatedPlayed: false,
      meetings: 6,
      bannersScored: 2,
      unaligned: 1,
      winnerPoints: Math.max(aby, krk),
      gap: Math.abs(aby - krk),
    });
    expect(measure.sweeps + measure.close).toBe(6);
    // Dans l'ordre des lignées de `data`, toujours le même.
    expect(measure.lineages).toEqual([
      { lineage: "tyrannosaur", apexes: 2, points: sumOf(world, "tyrannosaur") },
      { lineage: "pterosaur", apexes: 2, points: sumOf(world, "pterosaur") },
    ]);
  });

  it("à une seule bannière, pas d'écart", () => {
    const measure = tournamentMeasure(
      worldTournament(crowded([entry(1, { banner: "mer" }), entry(2)])),
    );
    expect(measure.gap).toBeNull();
    expect(measure.tiedLast).toBe(1);
  });
});

function sumOf(world: ReturnType<typeof worldTournament>, lineage: string): number {
  return world.standings
    .filter((row) => row.human && row.lineage === lineage)
    .reduce((sum, row) => sum + row.points, 0);
}

describe("le Hall of Fame d'un monde, relu (règle C-01)", () => {
  const fame = () =>
    tournamentFame(
      worldTournament(
        crowded([
          strong(1, { banner: "aby", name: "Velum" }),
          strong(2, { banner: "aby", name: "Corail" }),
        ]),
      ),
    );

  it("celui que le moteur a fait se relit tel quel, après un aller-retour en JSON", () => {
    const made = fame();
    expect(readTournamentFame(JSON.parse(JSON.stringify(made)))).toEqual(made);
    const empty = { winner: null, champion: null, apexes: { humans: 0, simulated: 3 } };
    expect(readTournamentFame(empty)).toEqual(empty);
  });

  it("un champ inconnu ne passe pas ; une valeur abîmée le rend illisible", () => {
    const made = fame();
    const extra = {
      ...made,
      compte: "x",
      champion: { ...made.champion, slot: 3 },
      winner: made.winner === null ? null : { ...made.winner, landedAt: 5 },
    };
    expect(readTournamentFame(extra)).toEqual(made);
    expect(readTournamentFame({ ...made, champion: { ...made.champion, rank: -1 } })).toBeNull();
    expect(readTournamentFame({ ...made, winner: { banner: "aby", points: 3 } })).toBeNull();
    expect(readTournamentFame({ ...made, apexes: { humans: "deux", simulated: 0 } })).toBeNull();
    expect(readTournamentFame([made])).toBeNull();
  });
});
