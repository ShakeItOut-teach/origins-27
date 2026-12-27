/**
 * La Gazette en mots : ses nouvelles, ses familles de gènes, et le texte à coller sur Discord.
 * La page (`ui/GazetteSheet.tsx`) ne fait que les montrer (règle F-02).
 */
import type { ApexEntry, Gazette, GazetteNews, RankRow } from "@o27/core";
import { FOSSIL_AGES, GENE_FAMILIES, SEASON_DAYS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { bannerLabel } from "./banner";
import { landWordKey } from "./eventNames";
import { organismName } from "./organismName";
import { fillText, formatOrdinal, translate } from "./text";
import type { Lang } from "./text";

/**
 * Une nouvelle, en une phrase. Un APEX lit sa Gazette depuis la terre ferme (`land`) : un
 * événement y porte son nom de terre, comme sur sa carte (ADR 0115).
 */
export function newsText(lang: Lang, news: GazetteNews, land: boolean): string {
  const zone = (index: number): string => translate(lang, `zone.${String(index)}.name` as TextKey);
  switch (news.kind) {
    case "zoneOpens":
      return fillText(translate(lang, "news.zoneOpens"), { zone: zone(news.zone) });
    case "event":
      return fillText(translate(lang, landWordKey(land, `news.event.${news.event}`)), {
        zone: zone(news.zone),
      });
    case "lastDays":
      return fillText(translate(lang, "news.lastDays"), { n: String(news.days) });
    case "leader":
      return news.me
        ? translate(lang, "news.leaderMe")
        : fillText(translate(lang, "news.leader"), { name: organismName(lang, news.name) });
    case "allianceLeads":
      return fillText(translate(lang, "news.allianceLeads"), {
        name: bannerLabel(lang, news.banner),
      });
    case "apexLanded":
      return news.me
        ? translate(lang, "news.apexLandedMe")
        : fillText(translate(lang, "news.apexLanded"), { name: news.name });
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
  return row.me ? translate(lang, "gazette.you") : organismName(lang, row.name);
}

/** Au-delà, le texte copié pour Discord compte les APEX suivants sans les nommer. */
export const DISCORD_APEXES = 10;

/** Le nom d'un APEX au journal : « Vous » pour le joueur. */
export function apexName(lang: Lang, entry: ApexEntry): string {
  return entry.me ? translate(lang, "gazette.you") : entry.name;
}

/**
 * Le journal des APEX en une ligne, pour Discord : les premiers arrivés, nommés avec leur lignée
 * et leur jour, puis le compte des suivants. `null` quand personne n'est sorti des eaux.
 */
export function apexJournalText(lang: Lang, apexes: readonly ApexEntry[]): string | null {
  if (apexes.length === 0) return null;
  const t = (key: TextKey): string => translate(lang, key);
  const named = apexes.slice(0, DISCORD_APEXES).map((entry) =>
    fillText(t("gazette.apexEntry"), {
      place: formatOrdinal(entry.place, lang),
      name: apexName(lang, entry),
      lineage: t(`lineage.${entry.lineage}.name`),
      day: entry.day,
    }),
  );
  const rest = apexes.length - named.length;
  if (rest === 1) named.push(t("gazette.apexesMoreOne"));
  if (rest > 1) named.push(fillText(t("gazette.apexesMore"), { n: rest }));
  return fillText(t("gazette.apexesLine"), { list: named.join(" · ") });
}

/**
 * La Gazette en quelques lignes de texte, à coller sur Discord. Ceux qui la lisent là sont surtout
 * sous la mer : la nouvelle garde le nom de mer de l'événement, celui de leur carte.
 */
export function gazetteText(lang: Lang, paper: Gazette): string {
  const t = (key: TextKey): string => translate(lang, key);
  const lines = [
    `**${fillText(t("gazette.kicker"), { day: String(Math.min(paper.day, SEASON_DAYS)), total: String(SEASON_DAYS) })}**`,
    `> ${paper.headline === null ? t("gazette.calm") : newsText(lang, paper.headline, false)}`,
    `${t("gazette.top")} : ${paper.top.map((row, index) => `${String(index + 1)}. ${rowName(lang, row)}`).join(" · ")}`,
  ];
  // Le journal des APEX : la récompense de l'APEX est d'y être inscrit (BP-04).
  const journal = apexJournalText(lang, paper.apexes);
  if (journal !== null) lines.push(journal);
  if (paper.leading !== null) {
    lines.push(`${t("gazette.leading")} : ${bannerLabel(lang, paper.leading.banner)}`);
  }
  if (paper.families !== null) {
    lines.push(`${t("gazette.families")} : ${familiesText(lang, paper.families)}`);
  }
  lines.push(
    `${t("gazette.fossil")} : ${t(`fossil.${paper.fossil}.name`)} (${fillText(t("gazette.ago"), { n: String(FOSSIL_AGES[paper.fossil]) })}). ${t(`fossil.${paper.fossil}.fact`)}`,
    `${t("gazette.myRank")} : ${String(paper.rank)} · ${t(`league.${String(paper.league)}.name` as TextKey)}`,
  );
  return lines.join("\n");
}
