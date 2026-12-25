import { describe, expect, it } from "vitest";
import { en, enAddress, enLink, fr, frAddress, frLink } from "./index";
import { enCentrosomePage, frCentrosomePage } from "./centrosome-page";
import { enLegal, frLegal } from "./i18n/legal";
import { enScience, frScience } from "./i18n/science";
import { enUpdates, enUpdatesScience, frUpdates, frUpdatesScience } from "./updates";

/**
 * Les noms des organites passent par leur clé, jamais écrits en dur (charte G-34) : un texte qui
 * parle d'un organite dit `{o:…}` (ou `{organelle}` pour une note de mise à jour), et l'écran y met
 * le nom dans le mode de mots du joueur (« Réticulum » ou « Réticulum rugueux »).
 *
 * Contrôlé pour les quatre organites de l'ADR 0104. Les dix d'origine ont des textes plus anciens
 * qui écrivent encore leur nom en dur (« Noyau de niveau {n} ») : ils ne sont pas couverts ici.
 */
const SETS: readonly (readonly [string, Readonly<Record<string, string | undefined>>])[] = [
  ["fr", fr],
  ["en", en],
  ["frLink", frLink],
  ["enLink", enLink],
  ["frAddress", frAddress],
  ["enAddress", enAddress],
  ["frLegal", frLegal],
  ["enLegal", enLegal],
  ["frScience", frScience],
  ["enScience", enScience],
  ["frCentrosomePage", frCentrosomePage],
  ["enCentrosomePage", enCentrosomePage],
  ["frUpdates", frUpdates],
  ["enUpdates", enUpdates],
  ["frUpdatesScience", frUpdatesScience],
  ["enUpdatesScience", enUpdatesScience],
];

const NEW_NAMES =
  /\b(?:Plasmide|Plasmid|Réticulum|Reticulum|Symbiosome|Jonctions|Junctions|junctions)\b/u;

/** Les clés où le nom est chez lui : le nom même de l'organite. */
const isNameKey = (key: string) => /^organelle\.\w+\.name$/.test(key);

describe("les noms des quatre nouveaux organites (G-34, ADR 0104)", () => {
  it("ne sont écrits qu'à leur clé `organelle.<id>.name`, partout ailleurs par `{o:…}`", () => {
    const found: string[] = [];
    for (const [set, texts] of SETS) {
      for (const [key, text] of Object.entries(texts)) {
        if (text === undefined || isNameKey(key)) continue;
        if (NEW_NAMES.test(text)) found.push(`${set}:${key}`);
      }
    }
    expect(found).toEqual([]);
  });
});
