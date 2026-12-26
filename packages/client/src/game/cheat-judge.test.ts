// « Triche », le jugement d'un signalement par le gardien (R-142d2) : « Tricheur » seulement là où
// le serveur le dit possible, au moins un tricheur ou une nourrissière, chaque compte désigné par
// son numéro ; la confirmation dit ce qui arrive à chacun ; les sanctions et les mesures se lisent,
// même d'une sorte que le site ne connaît pas encore ; rien d'un serveur d'avant.
import type { CheatAccountRead } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  canJudge,
  cheatLoot,
  choiceOf,
  choose,
  judgmentOf,
  judgmentSummary,
  measuresLine,
  sanctionLine,
  startChoices,
  verdictsFor,
} from "./cheat-judge";
import type { CheatReportRead } from "./cheat-judge";

const account = (
  nom: string,
  numero: number | undefined,
  tricheurPossible: boolean,
): CheatAccountRead => ({
  nom,
  palier: 3,
  zone: 1,
  place: 9,
  monde: 1,
  visiteur: false,
  role: tricheurPossible ? "profite" : "pille",
  pillages: 3,
  ...(numero === undefined ? {} : { numero, pris: tricheurPossible ? 120 : 0, subi: 0 }),
  ...(numero === undefined ? {} : { tricheurPossible }),
});

const REPORT: CheatReportRead = {
  id: 7,
  sorte: "meme_ip_pillages",
  creeLe: 0,
  comptes: [account("Ala", 1, true), account("Bo", 2, false)],
};
const OLD: CheatReportRead = { ...REPORT, comptes: [account("Ala", undefined, false)] };

describe("« Triche » sur un signalement", () => {
  it("se propose seulement quand le serveur donne le numéro de chaque compte", () => {
    expect(canJudge(REPORT)).toBe(true);
    expect(canJudge(OLD)).toBe(false);
    expect(canJudge({ ...REPORT, comptes: [] })).toBe(false);
    expect(judgmentOf(OLD, startChoices(OLD))).toBeNull();
  });

  it("« Tricheur » seulement pour le compte à qui il est possible", () => {
    expect(verdictsFor(REPORT.comptes[0] as CheatAccountRead)).toEqual([
      "tricheur",
      "nourrissiere",
      "pas_concerne",
    ]);
    expect(verdictsFor(REPORT.comptes[1] as CheatAccountRead)).toEqual([
      "nourrissiere",
      "pas_concerne",
    ]);
    const bo = REPORT.comptes[1] as CheatAccountRead;
    const choices = startChoices(REPORT);
    expect(choose(choices, bo, "tricheur")).toBe(choices);
  });

  it("au départ personne n'est concerné, et il faut au moins un tricheur ou une nourrissière", () => {
    const choices = startChoices(REPORT);
    expect(choices).toEqual({ 1: "pas_concerne", 2: "pas_concerne" });
    expect(judgmentOf(REPORT, choices)).toBeNull();
    const ala = REPORT.comptes[0] as CheatAccountRead;
    const bo = REPORT.comptes[1] as CheatAccountRead;
    const chosen = choose(choose(choices, ala, "tricheur"), bo, "nourrissiere");
    expect(choiceOf(chosen, ala)).toBe("tricheur");
    // Chaque compte par son numéro, jamais par son identifiant (règle B-18).
    expect(judgmentOf(REPORT, chosen)).toEqual({
      id: 7,
      comptes: [
        { numero: 1, verdict: "tricheur" },
        { numero: 2, verdict: "nourrissiere" },
      ],
    });
  });

  it("un « Tricheur » devenu impossible ne part pas", () => {
    const chosen = { 1: "pas_concerne", 2: "tricheur" } as const;
    expect(judgmentOf(REPORT, chosen)).toBeNull();
  });

  it("la confirmation dit, pour chaque compte, son verdict et ce qui va lui arriver", () => {
    const ala = REPORT.comptes[0] as CheatAccountRead;
    const lines = judgmentSummary(REPORT, choose(startChoices(REPORT), ala, "tricheur"), "fr");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^Ala — Tricheur\u00a0: un avertissement/);
    expect(lines[1]).toBe("Bo — Pas concerné : rien.");
    const en = judgmentSummary(REPORT, startChoices(REPORT), "en");
    expect(en[0]).toBe("Ala — Not involved: nothing.");
    for (const line of [...lines, ...en]) expect(line).not.toMatch(/[{}]/);
  });
});

describe("entre amis (R-142g, ADR 0211)", () => {
  const FRIENDS: CheatReportRead = { ...REPORT, sorte: "amis_pillages" };
  const both = { 1: "tricheur", 2: "nourrissiere" } as const;

  it("la confirmation dit ce qui attend l'ami pillé, et rien ne change pour la même adresse", () => {
    expect(judgmentSummary(FRIENDS, both, "fr")[1]).toBe(
      "Bo — Nourrissière : un avertissement d’ami pillé, un seul par saison, s’il avait été prévenu à temps et était encore ami au combat\u00a0; sinon, rien.",
    );
    expect(judgmentSummary(FRIENDS, both, "en")[1]).toBe(
      "Bo — Feeder: a raided friend’s warning, one per season, if they had been told in time and were still friends at the time of the fight; otherwise, nothing.",
    );
    expect(judgmentSummary(REPORT, both, "fr")[1]).toContain("L’effacement de sa cellule");
    expect(judgmentSummary(FRIENDS, both, "fr")[0]).toBe(judgmentSummary(REPORT, both, "fr")[0]);
  });

  it("entre amis, « Nourrissière » pour qui pille n'annonce aucun avertissement", () => {
    const fed = { 1: "nourrissiere", 2: "nourrissiere" } as const;
    expect(judgmentSummary(FRIENDS, fed, "fr")[0]).toBe("Ala — Nourrissière\u00a0: rien.");
    expect(judgmentSummary(FRIENDS, fed, "en")[0]).toBe("Ala — Feeder: nothing.");
    for (const lang of ["fr", "en"] as const) {
      expect(judgmentSummary(FRIENDS, fed, lang)[1]).toBe(judgmentSummary(FRIENDS, both, lang)[1]);
      expect(judgmentSummary(REPORT, fed, lang)[0]).toContain(
        lang === "fr" ? "L’effacement de sa cellule" : "Erasing the cell",
      );
    }
  });

  it("l'avertissement de l'ami pillé a son nom, et sa mesure se lit quand elle est là", () => {
    const sanction = {
      ...{ id: 3, nom: "Bo", sorte: "avertissement_pille", role: "nourrissiere" },
      ...{ etat: "en_cours", par: "jeu", creeLe: 0, vue: false },
    };
    expect(sanctionLine(sanction, "fr")).toMatch(/^Bo · avertissement de l’ami pillé · /);
    expect(sanctionLine(sanction, "en")).toMatch(/^Bo · raided friend’s warning · /);
    const known = { ecartes: 0, juges: 1, avertissements: 2, parLeJeu: 2, vues: 0 };
    expect(measuresLine({ ...known, amisPilles: 1 }, "fr")).toContain(
      " · amis pillés jugés\u00a0: 1",
    );
    expect(measuresLine({ ...known, amisPilles: 0 }, "en")).toMatch(/ · raided friends judged: 0$/);
    expect(measuresLine(known, "fr")).not.toContain("amis");
  });
});

describe("le butin, les sanctions et les mesures", () => {
  it("le butin de la saison entre les comptes ; rien d'un serveur d'avant", () => {
    expect(cheatLoot(REPORT.comptes[0] as CheatAccountRead, "fr")).toBe(
      "butin pris aux autres : 120 · perdu : 0",
    );
    expect(cheatLoot(OLD.comptes[0] as CheatAccountRead, "fr")).toBeNull();
  });

  it("une sanction : qui, quoi, quand, par qui, l'état ; une sorte inconnue se dit « sanction »", () => {
    const sanction = {
      id: 3,
      nom: "Ala",
      sorte: "avertissement",
      role: "tricheur",
      etat: "en_cours",
      par: "jeu",
      creeLe: Date.UTC(2026, 11, 5, 10, 0),
      vue: false,
    };
    const line = sanctionLine(sanction, "fr");
    expect(line).toMatch(/^Ala · avertissement · .+ · par le jeu · en cours · pas encore vue$/);
    const later = {
      ...sanction,
      nom: null,
      sorte: "bannissement",
      etat: "annulee",
      par: "gardien",
      vue: true,
    };
    expect(sanctionLine(later, "fr")).toMatch(
      /^Sans nom · sanction · .+ · par un gardien · annulée · vue$/,
    );
    expect(sanctionLine(later, "en")).toMatch(
      /^No name · sanction · .+ · by a guardian · cancelled · seen$/,
    );
  });

  it("les mesures de la saison, sur une ligne, sans trou {n}", () => {
    const line = measuresLine(
      { ecartes: 1, juges: 2, avertissements: 3, parLeJeu: 1, vues: 0 },
      "fr",
    );
    expect(line).toBe("écartés : 1 · jugés : 2 · avertissements : 3 · par le jeu : 1 · vues : 0");
  });
});
