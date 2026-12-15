// Ce que l'écran dit du tournoi des APEX (ADR 0111) : des lignes simples, les nombres et les
// rangs écrits comme partout dans le jeu, le pluriel écrit pour le nombre (G-35).
import { describe, expect, it } from "vitest";
import { readTournamentReply } from "./tournament";
import { COUNTED_PAYLOAD, NOT_APEX_PAYLOAD } from "./tournament.fixture";
import {
  FIRST_ROWS,
  apexLine,
  firstStandings,
  foeName,
  meetingLines,
  meetingResult,
  mineLine,
  pointFor,
  pointsText,
  seasonDate,
  wonText,
  worldFame,
} from "./tournament-text";
import type { StandingRow } from "./tournament";

const counted = (payload: unknown = COUNTED_PAYLOAD) => {
  const reply = readTournamentReply(payload);
  if (reply?.kind !== "counted") throw new Error("le monde devrait être compté");
  return reply;
};

describe("les mots du tournoi", () => {
  it("les points et les rencontres gagnées, au singulier comme au pluriel", () => {
    expect(pointsText("fr", 0)).toBe("0 point");
    expect(pointsText("fr", 1)).toBe("1 point");
    expect(pointsText("fr", 1_214)).toBe("1 214 points");
    expect(pointsText("en", 0)).toBe("0 points");
    expect(pointsText("en", 1)).toBe("1 point");
    expect(wonText("fr", 1)).toBe("1 rencontre gagnée");
    expect(wonText("en", 3)).toBe("3 meetings won");
  });

  it("la ligne du joueur : sa place, ses points, ses rencontres gagnées", () => {
    const me = counted().me;
    if (me === null) throw new Error("le joueur est APEX");
    expect(mineLine("fr", me, 5)).toBe("3ᵉ sur 5 · 5 points · 2 rencontres gagnées");
    expect(mineLine("en", me, 5)).toBe("3rd of 5 · 5 points · 2 meetings won");
    expect(apexLine("fr", me)).toBe("Ankylosaure · 5 points");
  });

  it("la date d'une saison, à la façon de la langue", () => {
    const start = Date.UTC(2027, 0, 4);
    expect(seasonDate("fr", start)).toBe("4 janvier 2027");
    expect(seasonDate("en", start)).toBe("4 January 2027");
  });
});

describe("le Hall of Fame du monde", () => {
  it("l'alliance première, ses APEX humains par rang, et le meilleur APEX humain", () => {
    const fame = worldFame(counted());
    expect(fame.world).toBe(2);
    expect(fame.winner?.banner).toBe("aby");
    expect(fame.winner?.points).toBe(16);
    expect(fame.winner?.members.map((apex) => apex.name)).toEqual(["Velum gigas", "Lepto viridis"]);
    expect(fame.champion?.name).toBe("Velum gigas");
  });

  it("aucune alliance, aucun APEX humain : personne n'y entre", () => {
    const tournament = COUNTED_PAYLOAD.tournament;
    const fame = worldFame(
      counted({
        status: "done",
        tournament: {
          ...tournament,
          banners: [],
          standings: [tournament.standings[3]],
          me: null,
          meetings: [],
        },
      }),
    );
    expect(fame.winner).toBeNull();
    expect(fame.champion).toBeNull();
  });
});

describe("le classement montré", () => {
  const row = (rank: number): StandingRow => ({
    slot: 100 + rank,
    name: `Espèce ${String(rank)}`,
    lineage: "pterosaur",
    banner: null,
    human: true,
    points: 100 - rank,
    won: 0,
    rank,
  });
  const many = Array.from({ length: 30 }, (_, index) => row(index + 1));

  it("les premiers d'abord ; le joueur plus loin se retrouve au bout", () => {
    expect(firstStandings(many, null)).toHaveLength(FIRST_ROWS);
    const me = row(24);
    const shown = firstStandings(many, me);
    expect(shown).toHaveLength(FIRST_ROWS + 1);
    expect(shown.at(-1)?.rank).toBe(24);
    expect(firstStandings(many, row(2))).toHaveLength(FIRST_ROWS);
  });
});

describe("les rencontres du joueur", () => {
  it("de l'adversaire le mieux classé au dernier, avec l'issue et le troisième point", () => {
    const lines = meetingLines(counted());
    expect(lines.map((line) => line.foe?.rank)).toEqual([1, 2, 4, 5]);
    const [best, second, ocean, last] = lines;
    if (best === undefined || second === undefined || ocean === undefined || last === undefined)
      throw new Error("quatre rencontres");
    expect(meetingResult("fr", best)).toBe("Perdue 0–3");
    expect(best.thirdMine).toBe(false);
    expect(meetingResult("fr", second)).toBe("Perdue 1–2");
    expect(meetingResult("en", ocean)).toBe("Won 2–1");
    expect(ocean.thirdMine).toBe(true);
    expect(ocean.foe?.human).toBe(false);
    // Le troisième point à égalité : il va au premier sorti des eaux.
    expect(last.tie).toBe(true);
    expect(last.thirdMine).toBe(true);
    expect(foeName("fr", last)).toBe("Pinna solitaria");
  });

  it("un adversaire absent du classement garde une ligne, sans nom inventé", () => {
    const tournament = COUNTED_PAYLOAD.tournament;
    const [line] = meetingLines(
      counted({ status: "done", tournament: { ...tournament, standings: [] } }),
    );
    if (line === undefined) throw new Error("une rencontre");
    expect(line.foe).toBeNull();
    expect(foeName("fr", line)).toBe("Une autre lignée");
  });

  it("un joueur qui n'est pas APEX n'a aucune rencontre", () => {
    expect(meetingLines(counted(NOT_APEX_PAYLOAD))).toEqual([]);
  });

  it("à qui va un point", () => {
    expect(pointFor("fr", true, "Velum")).toBe("1 point pour vous");
    expect(pointFor("fr", false, "Velum")).toBe("1 point pour Velum");
  });
});
