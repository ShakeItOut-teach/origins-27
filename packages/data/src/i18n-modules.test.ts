import { describe, expect, it } from "vitest";
import { enGuard, frGuard } from "./guard";
import { en, fr } from "./index";
import { enArrivalFilm, frArrivalFilm } from "./arrival-film";
import { enCentrosomePage, frCentrosomePage } from "./centrosome-page";
import { enGuidePage, frGuidePage } from "./guide-page";
import { enHeroNews, frHeroNews } from "./hero-news";
import { enFriendsPage, frFriendsPage } from "./friends-page";
import { enMarchesPage, frMarchesPage } from "./marches-page";
import { enNameReports, frNameReports } from "./name-reports";
import { enProfileName, frProfileName } from "./profile-name";
import { enUpdates, frUpdates } from "./updates";

/** Le disque, pour lister les modules de textes (Node, dans un essai seulement). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readdirSync: (path: string) => string[];
      };
    };
  }
).process.getBuiltinModule("node:fs");
/** Le dossier de cet essai (Node). */
const here = (import.meta as unknown as { readonly dirname: string }).dirname;

/** Les clés de chaque module d'une langue (`i18n/fr/`, `i18n/en/`), lues module par module. */
async function moduleKeys(lang: "fr" | "en"): Promise<Map<string, string[]>> {
  const files = disk.readdirSync(`${here}/i18n/${lang}`).filter((file) => file.endsWith(".ts"));
  const keys = new Map<string, string[]>();
  for (const file of files) {
    const module = (await import(`./i18n/${lang}/${file.slice(0, -3)}.ts`)) as Record<
      string,
      unknown
    >;
    for (const value of Object.values(module))
      if (typeof value === "object" && value !== null)
        for (const key of Object.keys(value)) keys.set(key, [...(keys.get(key) ?? []), file]);
  }
  return keys;
}

/*
 * Une clé de texte vit dans un seul module de sa langue (ADR 0118, règle 11 du poste) : sinon, le
 * dernier module assemblé masque l'autre, et retoucher la copie masquée ne change rien à l'écran.
 */
describe("une clé de texte, un seul module", () => {
  for (const [lang, texts] of [
    [
      "fr",
      {
        ...fr,
        ...frUpdates,
        ...frGuard,
        ...frCentrosomePage,
        ...frGuidePage,
        ...frHeroNews,
        ...frArrivalFilm,
        ...frFriendsPage,
        ...frProfileName,
        ...frNameReports,
        ...frMarchesPage,
      },
    ],
    [
      "en",
      {
        ...en,
        ...enUpdates,
        ...enGuard,
        ...enCentrosomePage,
        ...enGuidePage,
        ...enHeroNews,
        ...enArrivalFilm,
        ...enFriendsPage,
        ...enProfileName,
        ...enNameReports,
        ...enMarchesPage,
      },
    ],
  ] as const) {
    it(`${lang} : aucune clé n'est écrite dans deux modules`, async () => {
      const keys = await moduleKeys(lang);
      const twice = [...keys].filter(([, files]) => files.length > 1);
      expect(twice).toEqual([]);
      expect(keys.size).toBe(Object.keys(texts).length);
    });
  }
});
