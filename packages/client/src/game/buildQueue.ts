/**
 * La file des chantiers, telle que le joueur la lit (demande du propriétaire, 13/12/2026), en
 * icônes et en chiffres (G-60) : pour chaque chantier qui attend, son rang, l'organite et le niveau
 * visé, ce qu'il a coûté (payé d'avance), sa durée et l'heure de fin prévue par le moteur
 * (`queueSchedule`). Le moteur ne retire que le dernier (ordre `unqueue`) : seul lui porte un bouton.
 */
import { queueSchedule } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { costFacts, doneAtFact, durationFact, organelleFact } from "./cellFacts";
import { line } from "./facts";
import type { Fact } from "./facts";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

/** Une ligne de la file, en faits : chacun ses icônes, ses chiffres et sa phrase. */
export interface QueueLine {
  readonly key: string;
  readonly rank: string;
  readonly organelle: OrganelleId;
  /** L'organite et le niveau visé : sa gravure, le niveau en pilule. */
  readonly what: Fact;
  /** Ce qu'il a coûté, ressource par ressource ; ce qui n'a rien coûté ne se montre pas. */
  readonly costs: readonly Fact[];
  /** Sa durée (« 1 h 05 »), puis l'heure de fin prévue (« 14:32 »). */
  readonly when: readonly [Fact, Fact];
  /** Le nom du bouton qui le retire, ou `null` : seul le dernier se retire. */
  readonly removeLabel: string | null;
}

export interface RunningLine {
  readonly what: Fact;
  readonly when: readonly [Fact, Fact];
}

const queuedName = (lang: Lang, organelle: OrganelleId, toLevel: number): string =>
  fillText(translate(lang, "queue.what"), {
    o: translate(lang, `organelle.${organelle}.name`),
    n: toLevel,
  });

export function queueShown(state: PlayerState): boolean {
  return (
    isVisible("buildQueue", state.tier) &&
    (state.buildQueue.length > 0 || state.construction !== null)
  );
}

export function queuedNames(state: PlayerState, lang: Lang): string {
  if (state.buildQueue.length === 0) return translate(lang, "queue.openRunning");
  const names = state.buildQueue.map((one) => queuedName(lang, one.organelle, one.toLevel));
  return fillText(translate(lang, "queue.open"), {
    list: new Intl.ListFormat(lang, { type: "unit" }).format(names),
  });
}

export function queueLines(state: PlayerState, lang: Lang, timeZone?: string): QueueLine[] {
  const plan = queueSchedule(state);
  return plan.map((entry, index) => {
    const name = translate(lang, `organelle.${entry.organelle}.name`);
    return {
      key: `${String(index)}-${entry.organelle}-${String(entry.toLevel)}`,
      rank: String(index + 1),
      organelle: entry.organelle,
      // Les icônes de l'organite, mais un nom qui dit le niveau visé, pas le niveau atteint.
      what: {
        ...organelleFact(lang, entry.organelle, entry.toLevel),
        label: queuedName(lang, entry.organelle, entry.toLevel),
      },
      costs: costFacts(lang, entry.paid),
      when: [
        durationFact(lang, entry.durationMs),
        doneAtFact(lang, entry.endsAt, state.now, timeZone),
      ],
      removeLabel:
        index === plan.length - 1
          ? fillText(translate(lang, "queue.removeLabel"), { o: name, n: entry.toLevel })
          : null,
    };
  });
}

export function runningLine(state: PlayerState, lang: Lang, timeZone?: string): RunningLine | null {
  const site = state.construction;
  if (site === null) return null;
  const d = formatDuration(site.endsAt - state.now, lang);
  return {
    what: {
      ...organelleFact(lang, site.organelle, site.toLevel),
      label: queuedName(lang, site.organelle, site.toLevel),
    },
    when: [
      {
        label: fillText(translate(lang, "fact.building"), { d }),
        parts: [{ icon: line("time"), text: d }],
      },
      doneAtFact(lang, site.endsAt, state.now, timeZone),
    ],
  };
}
