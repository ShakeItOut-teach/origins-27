/**
 * Les lignes d'une planche du Muséum : chacune est une seule phrase à trous de `data` (règle
 * F-07). La planche garde ses noms en texte libre ; une lignée, un fossile ou une crise que le
 * jeu ne connaît pas sont écartés, jamais traduits par une clé fabriquée (règle C-01).
 */
import type { MuseumPlate } from "@o27/core";
import { APEX_LINEAGES, CRISIS_KINDS, FOSSIL_IDS, leagueNameKey } from "@o27/data";
import type { ApexLineage } from "@o27/data";
import { formatOrdinal, translate } from "./text";
import type { Lang } from "./text";

export interface PlateLines {
  /** La lignée sortie des eaux, pour sa figure ; `null` si l'espèce est restée dans l'eau. */
  readonly figure: ApexLineage | null;
  readonly rank: string;
  readonly cousin: string | null;
  /** La lignée et sa place, ou « restée dans l'eau » ; `null` pour une lignée inconnue. */
  readonly lineage: string | null;
  readonly survivor: string | null;
}

export function plateLines(plate: MuseumPlate, lang: Lang): PlateLines {
  const cousin = FOSSIL_IDS.find((id) => id === plate.cousin);
  const lineage = APEX_LINEAGES.find((id) => id === plate.lineage);
  const crisis = CRISIS_KINDS.find((id) => id === plate.crisis);
  return {
    figure: lineage ?? null,
    rank: translate(lang, "museum.rankLine")
      .replace("{n}", String(plate.rank))
      .replace("{total}", String(plate.of))
      .replace("{league}", translate(lang, leagueNameKey(plate.league))),
    cousin:
      cousin === undefined
        ? null
        : translate(lang, "museum.cousinLine").replace(
            "{name}",
            translate(lang, `fossil.${cousin}.name`),
          ),
    lineage:
      plate.lineage === ""
        ? translate(lang, "museum.aquatic")
        : lineage === undefined
          ? null
          : translate(lang, "museum.lineageLine")
              .replace("{lineage}", translate(lang, `lineage.${lineage}.name`))
              .replace("{n}", formatOrdinal(plate.place, lang)),
    survivor:
      crisis === undefined
        ? null
        : translate(lang, "museum.survivor").replace(
            "{name}",
            translate(lang, `crisis.${crisis}.name`),
          ),
  };
}
