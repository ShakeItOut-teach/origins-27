import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SettingsEntries } from "./SettingsEntries";

const html = (lang: "fr" | "en", words = true): string =>
  renderToStaticMarkup(
    createElement(SettingsEntries, {
      lang,
      onSwitchLang: () => undefined,
      ...(words ? { onWords: () => undefined } : {}),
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

describe("la langue et les mots du jeu, dans « Ma partie » (retour du 13/12/2026)", () => {
  it("la fiche dit la langue du jeu, comment changer, et mène aux mots du jeu", () => {
    const fr = html("fr");
    expect(fr).toContain('data-testid="menu-lang"');
    expect(fr).toContain("Langue : français");
    expect(fr).toContain("Switch to English");
    expect(fr).toContain('data-testid="menu-words"');
    expect(html("en")).toContain("Passer en français");
    expect(html("fr")).toContain('<small lang="en">Switch to English</small>');
  });

  it("sans les mots du jeu (la saison est close), la fiche ne garde que la langue", () => {
    const closed = html("fr", false);
    expect(closed).toContain('data-testid="menu-lang"');
    expect(closed).not.toContain('data-testid="menu-words"');
  });

  it("l'écran de jeu donne sa partie au Profil, et la fiche close n'en a pas (ADR 0191)", () => {
    const app = read("../App.tsx");
    expect(app).toContain("<AccountButton");
    expect(app).toMatch(/<AccountSheet[^/]*play=\{\{/);
    expect(read("./SeasonGate.tsx")).not.toContain("play=");
  });

  it("l'écran de jeu n'a plus les boutons de langue et des mots en haut à droite", () => {
    const app = read("../App.tsx");
    expect(app).not.toContain('testId="lang"');
    expect(app).not.toContain('testId="lexicon-open"');
    expect(read("./SettingsMenu.tsx")).toContain("<SettingsEntries");
  });
});
