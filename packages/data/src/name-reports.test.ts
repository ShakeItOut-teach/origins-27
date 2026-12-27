import { describe, expect, it } from "vitest";
import {
  NAME_REPORTS,
  NameJudgeRequestSchema,
  NameReportReadSchema,
  ReportedNamesSchema,
  enNameReports,
  frNameReports,
} from "./name-reports";
import { NameRequestSchema } from "./requests";
import { PLAYER_NAME } from "./player-name";

const REPORT = { signaler: { place: 41, nom: "Vilain" } };
const SHOWN = {
  id: 7,
  name: "Vilain",
  species: "Lycozoon abyssalis",
  now: "Vilain",
  former: ["Velum"],
  reports: 3,
  since: 1_800_000_000_000,
  own: false,
};

describe("signaler un nom : la demande", () => {
  it("dit la place et le nom qu'on a vu, rien de plus", () => {
    expect(NameRequestSchema.parse(REPORT)).toEqual(REPORT);
  });

  it.each([
    [{ signaler: { place: 41 } }],
    [{ signaler: { nom: "Vilain" } }],
    [{ signaler: { place: -1, nom: "Vilain" } }],
    [{ signaler: { place: 1.5, nom: "Vilain" } }],
    [{ signaler: { place: 510, nom: "Vilain" } }],
    [{ signaler: { place: 41, nom: "" } }],
    [{ signaler: { place: 41, nom: "a".repeat(101) } }],
    [{ signaler: { ...REPORT.signaler, joueur: "moi" } }],
    [{ ...REPORT, choisir: "Mirtal" }],
  ])("refusée : %j", (request) => {
    expect(NameRequestSchema.safeParse(request).success).toBe(false);
  });
});

describe("signaler un nom : la réponse", () => {
  it("se lit, avec l'espèce à montrer", () => {
    const read = { reported: "done", species: "Lycozoon abyssalis" };
    expect(NameReportReadSchema.parse({ status: "done", ...read })).toEqual(read);
  });

  it("un mot inconnu n'est pas une réussite", () => {
    expect(NameReportReadSchema.safeParse({ reported: "peut-être", species: null }).success).toBe(
      false,
    );
  });
});

describe("l'écran du gardien", () => {
  it("demande à lire, à garder ou à retirer, une chose à la fois", () => {
    for (const request of [{}, { garder: 7 }, { retirer: 7 }])
      expect(NameJudgeRequestSchema.parse(request)).toEqual(request);
    for (const request of [{ garder: 0 }, { retirer: "7" }, { garder: 7, retirer: 7 }, null])
      expect(NameJudgeRequestSchema.safeParse(request).success).toBe(false);
  });

  it("lit les noms et la décision ; un mot inconnu se lit « rien de décidé »", () => {
    expect(ReportedNamesSchema.parse({ names: [SHOWN], decided: "kept" })).toEqual({
      names: [SHOWN],
      decided: "kept",
    });
    expect(ReportedNamesSchema.parse({ names: [], decided: "tomorrow" }).decided).toBeUndefined();
  });

  it.each([
    [{ ...SHOWN, name: "" }],
    [{ ...SHOWN, reports: 0 }],
    [{ ...SHOWN, since: "hier" }],
    [{ ...SHOWN, own: undefined }],
  ])("une ligne abîmée est refusée : %j", (row) => {
    expect(ReportedNamesSchema.safeParse({ names: [row] }).success).toBe(false);
  });
});

describe("les réglages et les textes", () => {
  it("la limite glisse sur des heures, comme le dit son texte", () => {
    expect(frNameReports["nameReport.limit"]).toContain("{n} noms en {hours} heures");
    expect(enNameReports["nameReport.limit"]).toContain("{n} names in {hours} hours");
  });

  it("un signalement dure au moins autant qu'un nom précédent reste lisible", () => {
    expect(NAME_REPORTS.keepDays).toBeGreaterThanOrEqual(PLAYER_NAME.formerDays);
  });

  it("les mêmes trous dans les deux langues", () => {
    const holes = (text: string): string[] => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
    for (const [key, text] of Object.entries(frNameReports))
      expect(holes(enNameReports[key as keyof typeof frNameReports]), key).toEqual(holes(text));
  });
});
