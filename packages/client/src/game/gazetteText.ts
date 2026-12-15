/**
 * La Gazette en mots : ses nouvelles, ses familles de gènes, et le texte à coller sur Discord.
 * La page (`ui/GazetteSheet.tsx`) ne fait que les montrer (règle F-02).
 */
import type { Gazette, GazetteNews, RankRow } from "@o27/core";
import { FOSSIL_AGES, GENE_FAMILIES, SEASON_DAYS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { bannerLabel } from "./banner";
import { translate } from "./text";
import type { Lang } from "./text";

/** Une nouvelle, en une phrase. */
export function newsText(lang: Lang, news: GazetteNews): string {
  const zone = (index: number): string => translate(lang, `zone.${String(index)}.name` as TextKey);
  switch (news.kind) {
    case "zoneOpens":
      return translate(lang, "news.zoneOpens").replace("{zone}", zone(news.zone));
    case "event":
      return translate(lang, `news.event.${news.event}`).replace("{zone}", zone(news.zone));
    case "lastDays":
      return translate(lang, "news.lastDays").replace("{n}", String(news.days));
    case "leader":
      return news.me
        ? translate(lang, "news.leaderMe")
        : translate(lang, "news.leader").replace("{name}", news.name);
    case "allianceLeads":
      return translate(lang, "news.allianceLeads").replace(
        "{name}",
        bannerLabel(lang, news.banner),
      );
    case "apexLanded":
      return news.me
        ? translate(lang, "news.apexLandedMe")
        : translate(lang, "news.apexLanded").replace("{name}", news.name);
  }
}

/** « Prédation 40 % · Mobilité 30 % · … », de la plus répandue à la plus rare. */
export function familiesText(lang: Lang, shares: NonNullable<Gazette["families"]>): string {
  return [...GENE_FAMILIES]
    .sort((one, other) => shares[other] - shares[one])
    .map((family) => `${translate(lang, `family.${family}.name`)} ${String(shares[family])} %`)
    .join(" · ");
}

export function rowName(lang: Lang, row: RankRow): string {
  return row.me ? translate(lang, "gazette.you") : row.name;
}

/** La Gazette en quelques lignes de texte, à coller sur Discord. */
export function gazetteText(lang: Lang, paper: Gazette): string {
  const t = (key: TextKey): string => translate(lang, key);
  const lines = [
    `**${t("gazette.kicker")
      .replace("{day}", String(Math.min(paper.day, SEASON_DAYS)))
      .replace("{total}", String(SEASON_DAYS))}**`,
    `> ${paper.headline === null ? t("gazette.calm") : newsText(lang, paper.headline)}`,
    `${t("gazette.top")} : ${paper.top.map((row, index) => `${String(index + 1)}. ${rowName(lang, row)}`).join(" · ")}`,
  ];
  if (paper.leading !== null) {
    lines.push(`${t("gazette.leading")} : ${bannerLabel(lang, paper.leading.banner)}`);
  }
  if (paper.families !== null) {
    lines.push(`${t("gazette.families")} : ${familiesText(lang, paper.families)}`);
  }
  lines.push(
    `${t("gazette.fossil")} : ${t(`fossil.${paper.fossil}.name`)} (${t("gazette.ago").replace("{n}", String(FOSSIL_AGES[paper.fossil]))}). ${t(`fossil.${paper.fossil}.fact`)}`,
    `${t("gazette.myRank")} : ${String(paper.rank)} · ${t(`league.${String(paper.league)}.name` as TextKey)}`,
  );
  return lines.join("\n");
}
