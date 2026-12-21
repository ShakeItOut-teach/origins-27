import { describe, expect, it } from "vitest";

/** Les fichiers du client tels qu'ils sont écrits (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
        readdirSync: (path: URL, options: { recursive: true }) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
const src = new URL("../", import.meta.url);
const files = disk
  .readdirSync(src, { recursive: true })
  .filter((path) => /\.(tsx?|css)$/.test(path) && !/\.test\.tsx?$/.test(path))
  .map((path) => ({ path, text: disk.readFileSync(new URL(path, src), "utf8") }));

/**
 * G-35 : un texte en UTF-8 relu comme du Windows-1252 (« é » devient « Ã© », « → » devient
 * « â†’ »). Le même détecteur que `packages/data/src/charte.test.ts` : l'octet de tête relu
 * (« Â », « Ã », « Å », « â »…), suivi d'un caractère de 0x80 à 0xBF ou d'un signe de 0x80 à 0x9F
 * de Windows-1252, que le français n'écrit jamais là.
 */
const CP1252_HIGH = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const DAMAGED = new RegExp(`[ÂÃÄÅÆËâ][\\u0080-\\u00BF${CP1252_HIGH}]`, "u");
const damage = (text: string) =>
  new TextDecoder("windows-1252").decode(new TextEncoder().encode(text));

describe("la charte dans le code du client (docs/identite/charte.md, partie 13)", () => {
  it("le détecteur voit chaque signe abîmé, et pas le français bien écrit", () => {
    for (const sign of ["é", "É", "×", "→", "’", "★", "✓", "●", "–", "·", "œ"]) {
      expect(DAMAGED.test(damage(`Un ${sign} ici`)), sign).toBe(true);
    }
    expect(DAMAGED.test("Un âge, une tâche · Île — œuvre, réglé…")).toBe(false);
  });

  it("G-35 : aucun texte abîmé par un double encodage dans le code", () => {
    const broken = files.filter(({ text }) => DAMAGED.test(text)).map(({ path }) => path);
    expect(broken).toEqual([]);
  });

  it("G-53 : aucun fichier du client, hors game/motion.ts, ne lit prefers-reduced-motion", () => {
    const found = files
      .filter(({ path, text }) => /\.tsx?$/.test(path) && text.includes("prefers-reduced-motion"))
      .map(({ path }) => path.replaceAll("\\", "/"));
    expect(found).toEqual(["game/motion.ts"]);
  });

  it("C-15, G-45 : chaque jeton de docs/identite/jetons.json a sa variable dans tokens.css", () => {
    const sheet = disk.readFileSync(new URL("theme/tokens.css", src), "utf8");
    const book = JSON.parse(
      disk.readFileSync(new URL("../../../docs/identite/jetons.json", src), "utf8"),
    ) as Record<string, { tokens?: { name: string; value: string }[] }>;
    const tokens = Object.values(book).flatMap((part) => part.tokens ?? []);
    expect(tokens.some(({ name }) => name === "radius-round")).toBe(true);
    const missing = tokens
      .filter(({ name, value }) => !sheet.includes(`--${name}: ${value};`))
      .map(({ name }) => name);
    expect(missing).toEqual([]);
  });
});
