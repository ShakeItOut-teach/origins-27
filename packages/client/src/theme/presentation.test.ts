import { en, fr } from "@o27/data";
import { describe, expect, it } from "vitest";

// La page de présentation relue telle que la voit le visiteur (charte § 12 et 13, ADR 0118).
// Les détecteurs sont ceux de `packages/data/src/charte.test.ts`, recopiés ici : `data` ne lit
// rien du client (règle C-06), et c'est le client qui publie ces pages.

/** Un trou `{n}` n'est pas un mot : on le retire avant de chercher. */
const withoutHoles = (text: string) => text.replace(/\{[^}]*\}/g, " ");

/**
 * G-35 : la ponctuation française. Une espace insécable (fine ou non), jamais une espace ordinaire
 * ni rien, avant « : ; ? ! » et à l'intérieur des guillemets ; des points de suspension en un seul
 * signe. Un deux-points entre deux chiffres (une heure, « 10:30 ») ou dans une adresse (« https:// »)
 * n'est pas de la ponctuation. Un trou `{n}` compte comme un mot : « {n} : » se lit « mot : ».
 */
const INSECABLE = "\\u00a0\\u202f";
const BAD_SPACING = new RegExp(
  [
    "(?<=\\S) [:;?!»]",
    "(?<=[\\p{L}\\p{N})»%])[;?!]",
    "(?<=[\\p{L})»%])[:](?!//)",
    "(?<=\\p{N}):(?!\\p{N})",
    "« ",
    `«(?![${INSECABLE}])`,
    `(?<![${INSECABLE}])»`,
    "\\.\\.\\.",
  ].join("|"),
  "u",
);
const badSpacing = (text: string) => BAD_SPACING.test(text.replace(/\{[^}]*\}/g, "x"));

/** Ramène un mot à ses lettres de base : « Ptérosaure » devient « pterosaure ». */
const plain = (word: string) => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * G-34 : une lignée a un seul nom par langue, celui de `lineage.*.name`. Un mot qui commence
 * comme ce nom (six lettres) doit être ce nom, au singulier ou au pluriel : « tyrannosaur » n'est
 * pas « Tyrannosaurus ». Pour un nom de plusieurs mots, le premier compte.
 */
function lineageMisnamed(
  names: Readonly<Record<string, string | undefined>>,
): (text: string) => string[] {
  const official = Object.entries(names)
    .filter(([key]) => /^lineage\.\w+\.name$/.test(key))
    .map(([, name]) => plain(name ?? "").split(/\s+/)[0] ?? "");
  return (text) =>
    (withoutHoles(text).match(/\p{L}+/gu) ?? []).filter((word) => {
      const mot = plain(word);
      const name = official.find((n) => mot.startsWith(n.slice(0, 6)));
      return name !== undefined && ![name, `${name}s`, `${name}x`].includes(mot);
    });
}

/**
 * La page de présentation (/decouvrir/, /discover/) est fabriquée par `scripts/make-presentation.cjs`
 * à partir des textes du jeu et des siens (charte § 12). On relit ici ce que voit le visiteur.
 */
const node = (
  globalThis as unknown as {
    readonly process: { readonly getBuiltinModule: (name: string) => unknown };
  }
).process;
const { createRequire } = node.getBuiltinModule("node:module") as {
  readonly createRequire: (from: string) => (id: string) => unknown;
};
const { readFileSync } = node.getBuiltinModule("node:fs") as {
  readonly readFileSync: (url: URL, encoding: "utf8") => string;
};
const presentation = createRequire(import.meta.url)(
  "../../../../scripts/make-presentation.cjs",
) as {
  readonly COPY: Readonly<Record<"fr" | "en", { readonly path: string }>>;
  readonly page: (lang: "fr" | "en") => string;
};
const LANGS = ["fr", "en"] as const;
const published = (lang: "fr" | "en") =>
  readFileSync(
    new URL(`../../public/${presentation.COPY[lang].path}/index.html`, import.meta.url),
    "utf8",
  );

/** Ce qu'un visiteur lit : le texte hors balises, et le texte des images (`alt`), ligne à ligne. */
function visibleLines(html: string): string[] {
  // Le texte des images (`alt`) et celui que montrent les moteurs et les partages (`<meta content>`).
  const alts = [...html.matchAll(/\s(?:alt|content)="([^"]*)"/g)].map((match) => match[1] ?? "");
  const text = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "\n")
    .replace(/<[^>]*>/g, "\n");
  return [...text.split("\n"), ...alts]
    .map((line) =>
      line
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
        .replaceAll("&#39;", "'")
        .replaceAll("&amp;", "&")
        .trim(),
    )
    .filter((line) => line !== "");
}

describe("la page de présentation", () => {
  it("est exactement celle que fabrique son script (on ne la retouche jamais à la main)", () => {
    for (const lang of LANGS) {
      expect(published(lang) === presentation.page(lang), lang).toBe(true);
    }
  });

  it("G-35 : la ponctuation française sur la page française", () => {
    expect(visibleLines(published("fr")).filter(badSpacing)).toEqual([]);
  });

  it("G-34 : chaque lignée y porte son nom du jeu, en français et en anglais", () => {
    for (const lang of LANGS) {
      const misnamed = lineageMisnamed(lang === "fr" ? fr : en);
      // Le nom savant de chaque planche (« Tyrannosaurus rex ») est du latin, pas un nom du jeu.
      const html = published(lang).replace(/<div class="latin">[^<]*<\/div>/g, "");
      expect(visibleLines(html).flatMap(misnamed), lang).toEqual([]);
    }
  });
});
