import { gazette, oceanRivals, organismProfile } from "@o27/core";
import { describe, expect, it } from "vitest";
import { attackFacts } from "./attack";
import { targetName } from "./cutTargets";
import { newsText, rowName } from "./gazetteText";
import { allied } from "./neighbours.fixture";
import { organismName } from "./organismName";
import { readTournamentReply } from "./tournament";
import { COUNTED_PAYLOAD } from "./tournament.fixture";
import { foeName, meetingLines } from "./tournament-text";

const ROBOT = { fr: "Spécimen\u00A0214", en: "Specimen\u00A0214" } as const;

describe.each(["fr", "en"] as const)("le nom d'un robot, en %s", (lang) => {
  const state = allied();
  const robot = organismProfile(27, 213).name;

  it("se dit dans la langue du joueur ; un nom choisi reste tel quel", () => {
    expect(organismName(lang, robot)).toBe(ROBOT[lang]);
    expect(organismName(lang, "Mirtal")).toBe("Mirtal");
  });

  it("à la carte, à l'annonce d'une attaque et dans la Gazette", () => {
    const rival = oceanRivals(state).find(({ id }) => id !== "") ?? null;
    if (rival === null) throw new Error("un robot attendu");
    const target = { id: rival.id, x: 0, y: 0, side: "pve", kind: "rival", rival } as const;
    expect(targetName(target, lang)).toBe(organismName(lang, rival.name));
    expect(attackFacts(9, 0, lang, robot)[0]?.value).toBe(ROBOT[lang]);
    const news = { kind: "leader", name: robot, me: false } as const;
    expect(newsText(lang, news, false)).toContain(ROBOT[lang]);
    const row = gazette(state).top.find(({ human, me }) => !human && !me);
    if (row === undefined) throw new Error("un robot au classement attendu");
    expect(rowName(lang, row)).toMatch(/^Sp[eé]cimen\u00A0\d+$/u);
  });

  it("au tournoi, même quand le serveur a gardé un ancien nom", () => {
    const reply = readTournamentReply(COUNTED_PAYLOAD);
    if (reply?.kind !== "counted") throw new Error("un tournoi compté attendu");
    const line = meetingLines(reply).find(({ foe }) => foe?.human === false);
    if (line === undefined) throw new Error("un robot rencontré attendu");
    expect(foeName(lang, line)).toBe(organismName(lang, { specimen: 42 }));
  });
});
