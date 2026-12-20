/**
 * « À savoir » en icônes et en chiffres (G-60, ADR 0147) : les tutos de l'arrivée disent ce qu'il
 * faut savoir par des faits, une icône et son chiffre, au moment où le joueur vient de le faire.
 * Leur phrase reste, courte, en ligne d'astuce. Les chiffres viennent des données et du moteur.
 */
import { MICRO, tapYield } from "@o27/core";
import { HERO_IDS } from "@o27/data";
import type { TextKey, TutorialId } from "@o27/data";
import { line } from "./facts";
import type { Fact, LegendWords } from "./facts";
import { fillText } from "./researchTree";
import { formatCount, translate } from "./text";
import type { Lang } from "./text";

type Facts = (lang: Lang, t: (key: TextKey) => string) => Fact[];

/** Un toucher sur la cellule : son gain, une fraction de sucre. */
const harvest: Facts = (lang, t) => {
  const amount = (tapYield() / MICRO).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB");
  const plus = fillText(t("amount.plus"), { n: amount });
  return [
    {
      label: fillText(t("know.tapFact"), { n: amount, r: t("resource.sugar") }),
      parts: [{ icon: line("tap") }, { icon: line("sugar"), text: plus }],
    },
  ];
};

/** Les héros de la saison, et leurs deux places : une en attaque, une en défense. */
const heroes: Facts = (lang, t) => [
  {
    label: fillText(t("know.heroesFact"), { n: HERO_IDS.length }),
    parts: [{ icon: line("heroes"), text: formatCount(HERO_IDS.length, lang) }],
  },
  {
    label: t("know.slotsFact"),
    parts: [
      { icon: line("attack"), text: formatCount(1, lang) },
      { icon: line("defense"), text: formatCount(1, lang) },
    ],
  },
];

/** Un chantier à la fois : la file n'existe pas encore à ce palier, elle ne se dit pas. */
const build: Facts = (lang, t) => [
  {
    label: fillText(t("know.buildFact"), { n: 1 }),
    parts: [{ icon: line("build"), text: formatCount(1, lang) }],
  },
];

const KNOW: Partial<Readonly<Record<TutorialId, Facts>>> = {
  Harvest: harvest,
  Heroes: heroes,
  Build: build,
};

/** Les faits d'« À savoir » pour ce tuto ; vide : il n'a que sa phrase. */
export function knowFacts(id: TutorialId, lang: Lang): Fact[] {
  const facts = KNOW[id];
  return facts === undefined ? [] : facts(lang, (key) => translate(lang, key));
}

/** Les mots de la légende d'« À savoir » : le sens des icônes ne change pas (G-04). */
export const KNOW_WORDS: LegendWords = {
  heroes: "know.legendHeroes",
  attack: "know.legendAttack",
  defense: "know.legendDefense",
  build: "know.legendBuild",
};
