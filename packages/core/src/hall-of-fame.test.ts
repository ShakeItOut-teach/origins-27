// Le Hall of Fame des saisons passées (ADR 0111, décisions 5 et 13, 26B) : le serveur le donne
// avec la foule ; le moteur le relit (règle C-01) et le rend tel quel, la dernière saison en tête,
// sans identifiant de joueur. Un appareil d'avant l'ignore (règle C-16).
import { describe, expect, it } from "vitest";
import { readCrowd, withCrowd } from "./crowd";
import {
  HALL_OF_FAME_LINES,
  HALL_OF_FAME_MEMBERS,
  hallOfFame,
  readHallOfFame,
} from "./hall-of-fame";
import { createPlayer } from "./player";

const apex = (name: string, rank: number) => ({
  name,
  lineage: "tyrannosaur",
  banner: "aby",
  points: 60 - rank,
  won: 20 - rank,
  rank,
});

const LINE = {
  seasonStart: 1_798_786_800_000,
  world: 1,
  winner: { banner: "aby", points: 214, apexes: 9, members: [apex("Velum", 1), apex("Corail", 3)] },
  champion: apex("Velum", 1),
};

describe("le Hall of Fame, relu", () => {
  it("garde les lignes bien formées, dans l'ordre du serveur", () => {
    const older = { ...LINE, seasonStart: 1_796_000_000_000, world: 2, winner: null };
    expect(readHallOfFame([LINE, older])).toEqual([LINE, older]);
  });

  it("une ligne sans meilleur APEX ni bannière gagnante se garde aussi", () => {
    const empty = { ...LINE, winner: null, champion: null };
    expect(readHallOfFame([empty])).toEqual([empty]);
  });

  it("écarte une ligne abîmée sans faire tomber les autres (C-01)", () => {
    const broken: unknown[] = [
      null,
      { ...LINE, world: 0 },
      { ...LINE, seasonStart: "hier" },
      { ...LINE, winner: { ...LINE.winner, banner: "pirates" } },
      { ...LINE, winner: { ...LINE.winner, members: "Velum" } },
      { ...LINE, champion: { ...LINE.champion, lineage: "licorne" } },
      { ...LINE, champion: { ...LINE.champion, name: "x".repeat(61) } },
      { ...LINE, champion: { ...LINE.champion, points: -1 } },
    ];
    expect(readHallOfFame([...broken, LINE])).toEqual([LINE]);
  });

  it("est borné : des lignes et des membres en trop sont coupés", () => {
    const crowded = {
      ...LINE,
      winner: {
        ...LINE.winner,
        members: Array.from({ length: HALL_OF_FAME_MEMBERS + 5 }, (_, i) =>
          apex(`E${String(i)}`, i + 1),
        ),
      },
    };
    const read = readHallOfFame(Array.from({ length: HALL_OF_FAME_LINES + 3 }, () => crowded));
    expect(read).toHaveLength(HALL_OF_FAME_LINES);
    expect(read?.[0]?.winner?.members).toHaveLength(HALL_OF_FAME_MEMBERS);
    // Le nombre d'APEX de la bannière reste celui du serveur.
    expect(read?.[0]?.winner?.apexes).toBe(9);
  });

  it("autre chose qu'une liste n'est pas un Hall of Fame", () => {
    expect(readHallOfFame({ lines: [LINE] })).toBeNull();
    expect(readHallOfFame(undefined)).toBeNull();
  });
});

describe("le Hall of Fame dans la foule", () => {
  it("arrive avec la foule et se lit dans la partie", () => {
    const crowd = readCrowd({ cards: [], hallOfFame: [LINE] });
    expect(crowd.hallOfFame).toEqual([LINE]);
    const state = withCrowd(createPlayer(3, 0, 0), crowd);
    expect(hallOfFame(state)).toEqual([LINE]);
  });

  it("absent, la foule n'en a pas, et la partie n'en montre aucun", () => {
    const crowd = readCrowd({ cards: [] });
    expect("hallOfFame" in crowd).toBe(false);
    expect(hallOfFame(withCrowd(createPlayer(3, 0, 0), crowd))).toEqual([]);
    expect(hallOfFame(createPlayer(3, 0, 0))).toEqual([]);
  });
});
