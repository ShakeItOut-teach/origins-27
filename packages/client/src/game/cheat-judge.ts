/**
 * « Triche », le jugement d'un signalement par le gardien (tâche R-142d2 ; spécification R-142,
 * partie 6.2) : un verdict par compte, « Tricheur », « Nourrissière » ou « Pas concerné », puis
 * une confirmation qui dit ce qui va arriver à chacun (règle F-13). Le compte est désigné par son
 * numéro dans le signalement, jamais par son identifiant (règle B-18). Le serveur revérifie tout.
 */
import { CHEAT_VERDICTS } from "@o27/data";
import type {
  CheatAccountRead,
  CheatJudgment,
  CheatMeasuresRead,
  CheatSanctionRead,
  CheatVerdict,
  CheatViewRead,
} from "@o27/data";
import { cheatDate, cheatName, cheatText } from "./cheat-text";
import { guardScreenText } from "./guardText";
import type { GuardKey } from "./guardText";
import { formatCount } from "./text";
import type { Lang } from "./text";

export type CheatReportRead = CheatViewRead["signalements"][number];

/** Le choix en cours : un verdict par numéro de compte. */
export type CheatChoices = Readonly<Record<number, CheatVerdict>>;

/**
 * « Triche » ne se propose que si le serveur donne le numéro de chaque compte : un serveur
 * d'avant (R-142c) ne le donne pas, et l'onglet n'a alors que « Pas de triche ».
 */
export function canJudge(report: CheatReportRead): boolean {
  return (
    report.comptes.length > 0 && report.comptes.every((account) => account.numero !== undefined)
  );
}

/**
 * Les verdicts possibles pour un compte. « Tricheur » seulement si le serveur le dit possible :
 * « S'il ne doit rien, c'est qu'il n'a pas triché. » (ADR 0058, section 5 ; ADR 0061).
 */
export function verdictsFor(account: CheatAccountRead): readonly CheatVerdict[] {
  return CHEAT_VERDICTS.filter(
    (verdict) => verdict !== "tricheur" || account.tricheurPossible === true,
  );
}

/** Au départ, personne n'est concerné : le gardien choisit qui l'est. */
export function startChoices(report: CheatReportRead): CheatChoices {
  const choices: Record<number, CheatVerdict> = {};
  for (const account of report.comptes) {
    if (account.numero !== undefined) choices[account.numero] = "pas_concerne";
  }
  return choices;
}

/** Le verdict choisi pour un compte, « Pas concerné » s'il n'y en a pas. */
export function choiceOf(choices: CheatChoices, account: CheatAccountRead): CheatVerdict {
  return account.numero === undefined
    ? "pas_concerne"
    : (choices[account.numero] ?? "pas_concerne");
}

/** Change le verdict d'un compte, si ce verdict lui est possible. */
export function choose(
  choices: CheatChoices,
  account: CheatAccountRead,
  verdict: CheatVerdict,
): CheatChoices {
  if (account.numero === undefined || !verdictsFor(account).includes(verdict)) return choices;
  return { ...choices, [account.numero]: verdict };
}

/**
 * Ce qui part au serveur ; `null` tant que le choix ne va pas : il faut au moins un tricheur ou
 * une nourrissière (sinon, c'est « Pas de triche »), et chaque verdict doit être possible.
 */
export function judgmentOf(report: CheatReportRead, choices: CheatChoices): CheatJudgment | null {
  if (!canJudge(report)) return null;
  const comptes = report.comptes.map((account) => ({
    numero: account.numero ?? 0,
    verdict: choiceOf(choices, account),
  }));
  const possible = report.comptes.every((account) =>
    verdictsFor(account).includes(choiceOf(choices, account)),
  );
  const someone = comptes.some((compte) => compte.verdict !== "pas_concerne");
  return possible && someone ? { id: report.id, comptes } : null;
}

const VERDICT_NAMES: Readonly<Record<CheatVerdict, GuardKey>> = {
  tricheur: "cheat.verdict.tricheur",
  nourrissiere: "cheat.verdict.nourrissiere",
  pas_concerne: "cheat.verdict.pasConcerne",
};

const VERDICT_OUTCOMES: Readonly<Record<CheatVerdict, GuardKey>> = {
  tricheur: "cheat.outcome.tricheur",
  nourrissiere: "cheat.outcome.nourrissiere",
  pas_concerne: "cheat.outcome.pasConcerne",
};

export function betweenFriends({ sorte }: Pick<CheatReportRead, "sorte">): boolean {
  return sorte === "amis_pillages";
}

function outcomeOf(
  report: CheatReportRead,
  { role }: CheatAccountRead,
  verdict: CheatVerdict,
): GuardKey {
  if (verdict !== "nourrissiere" || !betweenFriends(report)) return VERDICT_OUTCOMES[verdict];
  return role === "pille" ? "cheat.outcome.amiPille" : "cheat.outcome.pasConcerne";
}

export function verdictName(verdict: CheatVerdict, lang: Lang): string {
  return guardScreenText(lang, VERDICT_NAMES[verdict]);
}

/** La confirmation : pour chaque compte, son nom, son verdict et ce qui va lui arriver. */
export function judgmentSummary(
  report: CheatReportRead,
  choices: CheatChoices,
  lang: Lang,
): readonly string[] {
  return report.comptes.map((account) => {
    const verdict = choiceOf(choices, account);
    return guardScreenText(lang, "cheat.judge.line")
      .replace("{name}", cheatName(account, lang))
      .replace("{verdict}", verdictName(verdict, lang))
      .replace("{outcome}", guardScreenText(lang, outcomeOf(report, account, verdict)));
  });
}

/** Le butin de la saison entre les comptes du signalement ; rien d'un serveur d'avant. */
export function cheatLoot(account: CheatAccountRead, lang: Lang): string | null {
  if (account.pris === undefined || account.subi === undefined) return null;
  return guardScreenText(lang, "cheat.loot")
    .replace("{taken}", formatCount(account.pris, lang))
    .replace("{lost}", formatCount(account.subi, lang));
}

const REPORT_KINDS: ReadonlyMap<string, GuardKey> = new Map([
  ["meme_ip", "cheat.sameIp"],
  ["meme_ip_pillages", "cheat.sameIpRaids"],
  ["amis_pillages", "cheat.friendRaids"],
]);

export function reportKind({ sorte }: Pick<CheatReportRead, "sorte">): GuardKey {
  return REPORT_KINDS.get(sorte) ?? "cheat.otherReport";
}

const SANCTION_KINDS: Readonly<Record<string, GuardKey>> = {
  avertissement: "cheat.sanction.avertissement",
  avertissement_pille: "cheat.sanction.amiPille",
};

/**
 * Une sanction sur une ligne : qui, quoi, quand, par qui, et son état. Une sorte que le site ne
 * connaît pas encore (venue d'un serveur plus récent) se dit « Sanction ».
 */
export function sanctionLine(sanction: CheatSanctionRead, lang: Lang): string {
  const kind = SANCTION_KINDS[sanction.sorte] ?? "cheat.sanction.other";
  const facts = [
    sanction.nom ?? guardScreenText(lang, "cheat.noName"),
    guardScreenText(lang, kind),
    cheatDate(sanction.creeLe, lang),
    guardScreenText(
      lang,
      sanction.par === "jeu" ? "cheat.sanction.byGame" : "cheat.sanction.byGuard",
    ),
    guardScreenText(
      lang,
      sanction.etat === "annulee" ? "cheat.sanction.cancelled" : "cheat.sanction.running",
    ),
    guardScreenText(lang, sanction.vue ? "cheat.sanction.seen" : "cheat.sanction.unseen"),
  ];
  return facts.join(" · ");
}

/** Les mesures de la saison (règle C-17), sur une ligne. */
export function measuresLine(measures: CheatMeasuresRead, lang: Lang): string {
  return [
    cheatText("cheat.measures.dismissed", measures.ecartes, lang),
    cheatText("cheat.measures.judged", measures.juges, lang),
    cheatText("cheat.measures.warnings", measures.avertissements, lang),
    cheatText("cheat.measures.byGame", measures.parLeJeu, lang),
    cheatText("cheat.measures.seen", measures.vues, lang),
    ...(measures.amisPilles === undefined
      ? []
      : [cheatText("cheat.measures.amisPilles", measures.amisPilles, lang)]),
  ].join(" · ");
}
