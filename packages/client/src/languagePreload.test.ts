import { describe, expect, it } from "vitest";
import { initialLang } from "./game/text";
import { languageFiles, preloadScript, withPreload } from "./languagePreload";

const { runInNewContext } = (
  globalThis as unknown as {
    readonly process: {
      readonly getBuiltinModule: (name: "node:vm") => {
        readonly runInNewContext: (code: string, context: object) => unknown;
      };
    };
  }
).process.getBuiltinModule("node:vm");

const FILES = { fr: "/assets/texts-fr-abc.js", en: "/assets/texts-en-def.js" };

function preloaded(getItem: (key: string) => string | null, languages: readonly string[]) {
  const links: Record<string, unknown>[] = [];
  runInNewContext(preloadScript(FILES), {
    localStorage: { getItem },
    navigator: { languages },
    document: { createElement: () => ({}), head: { append: links.push.bind(links) } },
  });
  return links;
}

describe("la page demande tout de suite la langue du joueur", () => {
  it.each(
    [null, "fr", "en", "de", ""].flatMap((kept) =>
      [["fr-FR", "en"], ["fr"], ["FR-ca"], ["en-US", "fr"], ["de"], []].map(
        (languages) => [kept, languages] as const,
      ),
    ),
  )("choix gardé %s, appareil en %s : la même langue que le jeu", (kept, languages) => {
    const getItem = (key: string) => (key === "o27.langue" ? kept : null);
    expect(preloaded(getItem, languages)).toEqual([
      { rel: "modulepreload", crossOrigin: "", href: FILES[initialLang({ getItem }, languages)] },
    ]);
  });

  it("un stockage refusé : la langue de l'appareil", () => {
    const refused = () => {
      throw new Error("stockage refusé");
    };
    expect(preloaded(refused, ["fr"])).toMatchObject([{ href: FILES.fr }]);
  });

  it("nomme les fichiers de la construction, et s'arrête s'il en manque un", () => {
    const chunk = (lang: string, slash: string) => ({
      type: "chunk",
      fileName: `assets/texts-${lang}-1.js`,
      facadeModuleId: ["C:", "data", "src", `texts-${lang}.ts`].join(slash),
    });
    const bundle = { a: chunk("fr", "/"), b: chunk("en", "\\") };
    expect(languageFiles(bundle)).toEqual({
      fr: "/assets/texts-fr-1.js",
      en: "/assets/texts-en-1.js",
    });
    expect(() => languageFiles({ a: bundle.a })).toThrow("introuvable : en");
  });

  it("se place avant le script du jeu", () => {
    const page = withPreload('<meta /><script type="module" src="/a.js"></script>', FILES);
    expect(page.indexOf("data-language")).toBeLessThan(page.indexOf('type="module"'));
    expect(() => withPreload("<head></head>", FILES)).toThrow("introuvable");
  });
});
