/**
 * Le temps d'une alerte du repère « Alertes », en icône et en chiffre (G-60) : ce qui arrive (une
 * crise annoncée), ce qui finit (une crise en cours, une zone anoxique), la prochaine frappe du
 * Léviathan. La phrase reste dite aux lecteurs d'écran.
 */
import type { crisisOf, leviathanThreat, playerAnoxia } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { RailIcon } from "./railLegend";
import type { ScreenAlert } from "./screenAlerts";
import { fillText, formatCountdown } from "./text";
import type { Lang } from "./text";

type Crisis = NonNullable<ReturnType<typeof crisisOf>>;

export interface Left {
  readonly icon: RailIcon;
  readonly text: string;
  readonly label: string;
}

/** Ce qu'il faut savoir pour dire le temps d'une alerte. */
export interface AlertInput {
  readonly t: (key: TextKey) => string;
  readonly lang: Lang;
  readonly now: number;
  readonly crisis: ReturnType<typeof crisisOf> | null;
  readonly anoxia: ReturnType<typeof playerAnoxia> | null;
  readonly threat: ReturnType<typeof leviathanThreat> | null;
}

/** Un compte à rebours de repère, son icône, et sa phrase (« Fin dans 2 h »). */
export function countdown(
  icon: RailIcon,
  key: TextKey,
  ms: number,
  input: Pick<AlertInput, "t" | "lang">,
): Left {
  const text = formatCountdown(ms, input.lang);
  return { icon, text, label: fillText(input.t(key), { t: text }) };
}

function crisisLeft(crisis: Crisis, input: AlertInput): Left {
  return crisis.phase === "warning"
    ? countdown("approach", "rail.left.crisisWarning", crisis.startsAt - input.now, input)
    : countdown("time", "rail.left.crisisOn", crisis.endsAt - input.now, input);
}

/** Le temps qui reste avant (ou pendant) une alerte : ce qui arrive, ce qui finit, la frappe. */
export function alertLeft(alert: ScreenAlert, input: AlertInput): Left | null {
  const { crisis, anoxia, threat, now } = input;
  if (alert === "crisis" && crisis !== null) return crisisLeft(crisis, input);
  if (alert === "anoxia" && anoxia !== null)
    return countdown("time", "rail.left.endsIn", anoxia.endsAt - now, input);
  if (threat !== null)
    return countdown("attack", "rail.left.nextStrike", threat.strikesAt - now, input);
  return null;
}
