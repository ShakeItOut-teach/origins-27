import { createPlayer, gazette } from "@o27/core";
import type { ApexEntry, Gazette } from "@o27/core";
import { describe, expect, it } from "vitest";
import { DISCORD_APEXES, apexJournalText, apexPlaceText, gazetteText } from "./gazetteText";

const SEASON = 1_800_000_000_000;

function paper(apexes: readonly ApexEntry[]): Gazette {
  return { ...gazette(createPlayer(7, SEASON, SEASON + 3_600_000)), apexes };
}

const PTERO: ApexEntry = { name: "Humanus 9", lineage: "pterosaur", day: 24, place: 1, me: false };
const MINE: ApexEntry = { name: "Ma lignée", lineage: "ankylosaur", day: 25, place: 30, me: true };

describe("le journal des APEX, copié pour Discord (BP-04)", () => {
  it("la place à l'arrivée, dans la langue du joueur", () => {
    expect(apexPlaceText("fr", 1)).toBe("1er");
    expect(apexPlaceText("fr", 30)).toBe("30e");
    expect(apexPlaceText("en", 1)).toBe("No. 1");
    expect(apexPlaceText("en", 30)).toBe("No. 30");
  });

  it("chaque APEX, du premier au dernier, avec sa lignée et son jour ; le joueur dit « Vous »", () => {
    expect(apexJournalText("fr", [PTERO, MINE])).toBe(
      "Le journal des APEX : 1er Humanus 9 (Ptérosaure, jour 24) · 30e Vous (Ankylosaure, jour 25)",
    );
    expect(apexJournalText("en", [PTERO, MINE])).toBe(
      "The APEX journal: No. 1 Humanus 9 (Pterosaur, day 24) · No. 30 You (Ankylosaurus, day 25)",
    );
  });

  it("au-delà des premiers, les suivants sont comptés, au singulier comme au pluriel", () => {
    const many = (count: number): ApexEntry[] =>
      Array.from({ length: count }, (_, index) => ({ ...PTERO, place: index + 1 }));
    expect(apexJournalText("fr", many(DISCORD_APEXES + 1))).toMatch(/ · et une autre lignée$/);
    expect(apexJournalText("fr", many(DISCORD_APEXES + 4))).toMatch(/ · et 4 autres lignées$/);
    expect(apexJournalText("fr", many(DISCORD_APEXES))).not.toContain("autre");
  });

  it("entre dans le texte de la Gazette, sous les plus puissants ; personne : aucune ligne", () => {
    const lines = gazetteText("fr", paper([PTERO])).split("\n");
    const at = lines.findIndex((line) => line.startsWith("Le journal des APEX"));
    expect(at).toBe(3);
    expect(lines[2]).toMatch(/^Les plus puissants/);
    expect(gazetteText("fr", paper([]))).not.toContain("APEX");
  });
});
