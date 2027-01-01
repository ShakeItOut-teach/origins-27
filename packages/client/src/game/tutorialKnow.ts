/**
 * « À savoir » en icônes et en chiffres (G-60, ADR 0147) : les tutos de l'arrivée disent ce qu'il
 * faut savoir par des faits, une icône et son chiffre, au moment où le joueur vient de le faire.
 * Leur phrase reste, courte, en ligne d'astuce. Les chiffres viennent des données et du moteur.
 */
import { HERO_IDS, HERO_SLOTS } from "@o27/data";
import type { TextKey, TutorialId } from "@o27/data";
import { line } from "./facts";
import type { Fact, LegendWords } from "./facts";
import { slotLine } from "./heroFacts";
import { fillText, formatCount, translate } from "./text";
import type { Lang } from "./text";

type Facts = (lang: Lang, t: (key: TextKey) => string) => Fact[];

/** Les héros de la saison, et leurs deux places : une en attaque, une en défense. */
const heroes: Facts = (lang, t) => [
  {
    label: fillText(t("know.heroesFact"), { n: HERO_IDS.length }),
    parts: [{ icon: line("heroes"), text: formatCount(HERO_IDS.length, lang) }],
  },
  {
    label: t("know.slotsFact"),
    parts: HERO_SLOTS.map((slot) => ({ icon: line(slotLine(slot)), text: formatCount(1, lang) })),
  },
];

const build: Facts = (lang, t) => [
  {
    label: fillText(t("know.buildFact"), { n: 1 }),
    parts: [{ icon: line("build"), text: formatCount(1, lang) }],
  },
];

const KNOW: Partial<Readonly<Record<TutorialId, Facts>>> = {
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
