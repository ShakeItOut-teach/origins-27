/**
 * L'entraide de l'alliance en icônes et en chiffres (G-60) : le niveau en pilule, les membres et
 * ceux qui sont près de vous, le fanion de l’officier, votre contribution (sur ce qu'il faut pour devenir
 * officier), les crédits et les renforts possibles. La phrase d'avant (« Votre contribution :
 * 12 / 50 ») reste à voix haute ; le « ? » de l'écran dit ce que veut dire chaque icône.
 */
import { allianceLevel, allianceView, bannerList, isOfficer, reinforcements } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { TextKey } from "@o27/data";
import { factIcons, legendOf, line } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import { fillText } from "./researchTree";
import { translate } from "./text";
import type { Lang } from "./text";

/** Un chiffre et sa phrase : « Crédits d'alliance : 40 ». */
function said(lang: Lang, what: TextKey, n: string): string {
  return fillText(translate(lang, "fact.amount"), { what: translate(lang, what), n });
}

export function allianceFacts(state: PlayerState, lang: Lang): Fact[] {
  const alliance = state.alliance;
  const view = allianceView(state);
  if (alliance === null || view === null) return [];
  const t = (key: TextKey): string => translate(lang, key);
  const level = allianceLevel(view);
  const mine = bannerList(state).find((row) => row.mine);
  const members = String(mine?.members ?? 0);
  const near = String(mine?.near ?? 0);
  const officer = isOfficer(state);
  const points = officer
    ? String(alliance.points)
    : `${String(alliance.points)} ${fillText(t("alliance.ofPoints"), { n: String(BALANCE.alliance.officerPoints) })}`;
  const credits = String(alliance.credits);
  const help = fillText(t("alliance.plus"), { n: String(reinforcements(state, state.now)) });
  return [
    { label: said(lang, "label.level", String(level)), parts: [{ level }] },
    {
      label: said(lang, "legend.members", members),
      parts: [{ icon: line("members"), text: members }],
    },
    { label: said(lang, "legend.near", near), parts: [{ icon: line("near"), text: near }] },
    // Le rang ne se montre qu'officier : membre, c'est le rang de tous.
    ...(officer
      ? [
          {
            label: said(lang, "label.yourRank", t("label.officer")),
            parts: [{ icon: line("officer") }],
          },
        ]
      : []),
    {
      label: said(lang, "label.contribution", points),
      parts: [{ icon: line("give"), text: points }],
    },
    {
      label: said(lang, "label.credits", credits),
      parts: [{ icon: line("credits"), text: credits }],
    },
    {
      label: said(lang, "label.reinforcements", help),
      parts: [{ icon: line("ally"), text: help }],
    },
  ];
}

/** La légende du « ? » de l'entraide : chaque icône montrée, une fois. Calculée à l'ouverture (F-16). */
export function allianceLegend(state: PlayerState, lang: Lang): LegendEntry[] {
  return legendOf(lang, factIcons(allianceFacts(state, lang)));
}
