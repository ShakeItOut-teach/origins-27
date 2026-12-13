/**
 * La file des chantiers, telle que le joueur la lit (demande du propriétaire, 13/12/2026) : pour
 * chaque chantier qui attend, son rang, l'organite et le niveau visé, ce qu'il a coûté (payé
 * d'avance), sa durée et l'heure de fin prévue par le moteur (`queueSchedule`). Le moteur ne
 * retire que le dernier (ordre `unqueue`) : seul lui porte un bouton.
 */
import { queueSchedule } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { doneAtText } from "./doneAt";
import { fillText } from "./researchTree";
import { formatAmount, formatCountdown, translate } from "./text";
import type { Lang } from "./text";

/** Une ligne de la file, toute mise en forme. */
export interface QueueLine {
  readonly key: string;
  readonly rank: string;
  readonly organelle: OrganelleId;
  readonly name: string;
  /** « → niv. 5 ». */
  readonly level: string;
  /** Ce qu'il a coûté, ressource par ressource ; ce qui n'a rien coûté ne s'écrit pas. */
  readonly costs: readonly { readonly id: "sugar" | "bricks"; readonly amount: string }[];
  /** « 1 h 05 · fin vers 14:32 ». */
  readonly when: string;
  /** Le nom du bouton qui le retire, ou `null` : seul le dernier se retire. */
  readonly removeLabel: string | null;
}

export function queueLines(state: PlayerState, lang: Lang, timeZone?: string): QueueLine[] {
  const plan = queueSchedule(state);
  return plan.map((entry, index) => {
    const name = translate(lang, `organelle.${entry.organelle}.name`);
    const costs = (["sugar", "bricks"] as const)
      .filter((id) => entry.paid[id] > 0)
      .map((id) => ({ id, amount: formatAmount(entry.paid[id], lang) }));
    return {
      key: `${String(index)}-${entry.organelle}-${String(entry.toLevel)}`,
      rank: String(index + 1),
      organelle: entry.organelle,
      name,
      level: fillText(translate(lang, "queue.toLevel"), { n: entry.toLevel }),
      costs,
      when: fillText(translate(lang, "queue.when"), {
        d: formatCountdown(entry.durationMs, lang),
        at: doneAtText(entry.endsAt, state.now, lang, timeZone),
      }),
      removeLabel:
        index === plan.length - 1
          ? fillText(translate(lang, "queue.removeLabel"), { o: name, n: entry.toLevel })
          : null,
    };
  });
}
