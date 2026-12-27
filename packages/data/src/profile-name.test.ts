import { describe, expect, it } from "vitest";
import { PLAYER_NAME } from "./player-name";
import { NAME_ANSWERS, NameReadSchema, enProfileName, frProfileName } from "./profile-name";

const READ = { status: "done", name: "Mirtal", nextAt: 1_800_000_000_000 };

describe("la réponse de /nom, lue par l'appareil", () => {
  it("lit le nom, la date du prochain changement et ce que le serveur a décidé", () => {
    expect(NameReadSchema.parse({ ...READ, chosen: "taken" })).toEqual({
      name: "Mirtal",
      nextAt: 1_800_000_000_000,
      chosen: "taken",
    });
    expect(NameReadSchema.parse({ status: "done", name: null, nextAt: null })).toEqual({
      name: null,
      nextAt: null,
    });
  });

  it("quitter l'écriture s'annule, sans rien défaire : « Cancel », pas « Undo »", () => {
    expect([frProfileName["name.cancel"], enProfileName["name.cancel"]]).toEqual([
      "Annuler",
      "Cancel",
    ]);
  });

  it("une réponse perdue ne dit que ce qu'on sait : le nom n'est pas confirmé", () => {
    expect(frProfileName["name.failed"]).toBe(
      "Ce nom n’est pas confirmé. Réessayez dans un instant.",
    );
    expect(enProfileName["name.failed"]).toBe("This name is not confirmed. Try again in a moment.");
  });

  it("chaque refus dit la suite, dans les deux langues (G-38)", () => {
    for (const key of ["name.reserved", "name.latin", "name.insult", "name.taken"] as const) {
      expect(frProfileName[key]).toMatch(/Essayez-en un autre\.$/);
      expect(enProfileName[key]).toMatch(/Try another one\.$/);
    }
    expect(enProfileName["name.sanctioned"]).toBe(
      "You received a warning: no new name this season.",
    );
  });

  it("un mot que cet écran ne connaît pas se lit « rien de décidé »", () => {
    expect(NameReadSchema.parse({ ...READ, chosen: "tomorrow" }).chosen).toBeUndefined();
  });

  it.each([
    ["sans nom", { name: undefined }],
    ["un nom vide", { name: "" }],
    ["une date en lettres", { nextAt: "demain" }],
    ["une date absente", { nextAt: undefined }],
  ])("%s : la réponse est refusée", (_, wrong) => {
    expect(NameReadSchema.safeParse({ ...READ, ...wrong }).success).toBe(false);
  });
});

describe("les textes du nom", () => {
  const holes = (text: string): string[] => [...text.matchAll(/\{\w+\}/g)].map(String).sort();

  it("les mêmes trous dans les deux langues", () => {
    for (const [key, text] of Object.entries(frProfileName))
      expect(holes(enProfileName[key as keyof typeof frProfileName]), key).toEqual(holes(text));
  });

  it("chaque refus du serveur a son texte", () => {
    for (const answer of NAME_ANSWERS)
      if (answer !== "done" && answer !== "locked")
        expect(Object.keys(frProfileName)).toContain(`name.${answer}`);
  });

  it("« par semaine » et « deux lettres » disent les réglages du jeu", () => {
    expect(PLAYER_NAME.changeDays).toBe(7);
    expect(PLAYER_NAME.minLetters).toBe(2);
    expect(frProfileName["name.hint"]).toContain("par semaine");
    expect(frProfileName["name.letters"]).toContain("deux lettres");
  });
});
