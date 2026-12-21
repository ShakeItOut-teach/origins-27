import { onLand, rivalName } from "@o27/core";
import type { Battle, PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { landWordKey } from "./eventNames";
import { translate } from "./text";
import type { Lang } from "./text";

/** Le titre d'un rapport : ce qui s'est passé, et avec qui. */
export function reportTitle(lang: Lang, state: PlayerState, report: Report): string {
  // Un APEX lit les frappes et la chasse du grand prédateur sous leur nom de terre (ADR 0115).
  const t = (key: TextKey): string => translate(lang, landWordKey(onLand(state), key));
  const outcome = report.won ? "won" : "lost";
  switch (report.kind) {
    case "raid":
    case "defense":
    case "escort":
    case "spy":
      return t(`reports.${report.kind}.${outcome}`).replace(
        "{name}",
        rivalName(state, report.who) || t("reports.someone"),
      );
    case "hunt":
      // Une chasse contre l'animal d'un événement : c'était le Léviathan.
      return t(
        report.who.startsWith("e:") ? `reports.beast.${outcome}` : `reports.hunt.${outcome}`,
      );
    case "leviathan":
      return t(`reports.leviathan.${outcome}`);
    case "harvest":
      return t("reports.harvest");
    case "famine":
      return t("reports.famine");
    case "turnback":
      // Le demi-tour du rival annoncé : cible changée, disparue ou protégée (ADR 0105).
      return t(`reports.turnback.${report.reason ?? "away"}`).replace(
        "{name}",
        rivalName(state, report.who) || t("reports.someone"),
      );
  }
}

/**
 * Le nom d'en face, s'il en a un : le Léviathan (ses frappes et la chasse de son animal), sinon le
 * rival, sinon « un rival » ; une proie, une récolte ou une famine n'ont pas de nom.
 */
export function nameOf(lang: Lang, state: PlayerState, report: Report): string | null {
  const t = (key: TextKey): string => translate(lang, key);
  if (report.kind === "leviathan" || (report.kind === "hunt" && report.who.startsWith("e:"))) {
    return t("story.kind.leviathan");
  }
  if (report.kind === "hunt" || report.kind === "harvest" || report.kind === "famine") return null;
  return rivalName(state, report.who) || t("reports.someone");
}

/** Pourquoi le rival annoncé a fait demi-tour ; `null` pour tout autre rapport. */
export function turnbackWhy(lang: Lang, report: Report): string | null {
  if (report.kind !== "turnback") return null;
  return translate(lang, `reports.turnbackWhy.${report.reason ?? "away"}`);
}

/** Un rapport qui porte le détail de son combat : il s'ouvre en page entière. */
export type BattleReport = Report & { readonly battle: Battle };

export function hasBattle(report: Report): report is BattleReport {
  return report.battle !== undefined;
}

/**
 * Le rapport du joueur lui-même pour ce combat, s'il le garde : seul lui sait le butin et les
 * pertes. Un combat lu dans le fil de l'alliance n'en a pas ; il ne se raconte pas, il se lit
 * en entier (ADR 0144), pour ne jamais dire « sans butin » d'un combat dont on ignore le butin.
 */
export function ownReport(state: PlayerState, report: Report): BattleReport | null {
  const own = state.reports.find(
    (kept) => kept.at === report.at && kept.kind === report.kind && kept.who === report.who,
  );
  return own !== undefined && hasBattle(own) ? own : null;
}
