import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SettingsEntries } from "./SettingsEntries";

const html = (lang: "fr" | "en"): string =>
  renderToStaticMarkup(
    createElement(SettingsEntries, {
      lang,
      onSwitchLang: () => undefined,
      onWords: () => undefined,
    }),
  );

const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const read = (path: string): string => disk.readFileSync(new URL(path, import.meta.url), "utf8");

describe("la langue et les mots du jeu, dans « Ma partie » (retour du 13/12/2026)", () => {
  it("la fiche dit la langue du jeu, comment changer, et mène aux mots du jeu", () => {
    const fr = html("fr");
    expect(fr).toContain('data-testid="menu-lang"');
    expect(fr).toContain("Langue : français");
    expect(fr).toContain("Switch to English");
    expect(fr).toContain('data-testid="menu-words"');
    expect(html("en")).toContain("Passer en français");
  });

  it("l'écran de jeu n'a plus les boutons de langue et des mots en haut à droite", () => {
    const app = read("../App.tsx");
    expect(app).not.toContain('testId="lang"');
    expect(app).not.toContain('testId="lexicon-open"');
    expect(read("./AccountSheet.tsx")).toContain("<SettingsEntries");
  });
});
