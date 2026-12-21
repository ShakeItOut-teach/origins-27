/**
 * La Cellule dite en icônes et en chiffres (règle G-60, « en règle générale ») : un organite par sa
 * gravure et son niveau en pilule, une durée par le chronomètre, l'heure de fin par le cadran, un
 * prix par le signe de chaque ressource. Chaque fait garde sa phrase pour les lecteurs d'écran.
 */
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { doneAtText } from "./doneAt";
import { line, organelleIcon } from "./facts";
import type { Fact } from "./facts";
import type { NextStep } from "./slideSteps";
import { fillText, formatAmount, formatDuration, translate } from "./text";
import type { Lang } from "./text";

/** L'organite et son niveau : sa gravure, puis le niveau en pilule (G-06). */
export function organelleFact(lang: Lang, id: OrganelleId, level: number): Fact {
  const name = translate(lang, `organelle.${id}.name`);
  return {
    label: fillText(translate(lang, "slide.organelle"), { o: name, n: level }),
    parts: [{ icon: organelleIcon(id), level }],
  };
}

/** Une durée : le chronomètre, puis le temps (« 3 min »). */
export function durationFact(lang: Lang, ms: number): Fact {
  const d = formatDuration(ms, lang);
  return {
    label: fillText(translate(lang, "fact.duration"), { d }),
    parts: [{ icon: line("time"), text: d }],
  };
}

/** L'heure de fin : le cadran, puis l'heure (« 16:13 », « demain 07:40 »). */
export function doneAtFact(lang: Lang, at: number, now: number, timeZone?: string): Fact {
  const when = doneAtText(at, now, lang, timeZone);
  return {
    label: fillText(translate(lang, "fact.doneAt"), { at: when }),
    parts: [{ icon: line("clock"), text: when }],
  };
}

/** Ce que coûte une ressource, à voix haute : « Sucres : 12 ». Le seul endroit où la phrase se fait. */
export function amountLabel(lang: Lang, id: ResourceId, amount: number): string {
  return fillText(translate(lang, "fact.amount"), {
    what: translate(lang, `resource.${id}`),
    n: formatAmount(amount, lang),
  });
}

/** Un prix, ressource par ressource ; ce qui ne coûte rien ne se montre pas. */
export function costFacts(lang: Lang, cost: Readonly<Partial<Record<ResourceId, number>>>): Fact[] {
  return RESOURCE_IDS.filter((id) => (cost[id] ?? 0) > 0).map((id) => ({
    label: amountLabel(lang, id, cost[id] ?? 0),
    parts: [{ icon: line(id), text: formatAmount(cost[id] ?? 0, lang) }],
  }));
}

/**
 * Le prochain pas : bâtir (le marteau) ou monter d'un niveau (le double chevron) et le niveau visé ;
 * la gravure de l'organite est à côté, dans son rond. La phrase d'avant reste à voix haute.
 */
export function nextStepFact(lang: Lang, step: NextStep): Fact {
  const t = translate.bind(null, lang);
  const name = t(`organelle.${step.id}.name`);
  const what = step.build
    ? fillText(t("slide.next.build"), { o: name })
    : fillText(t("slide.next.upgrade"), { o: name, n: step.toLevel });
  return {
    label: fillText(t("slide.next.label"), { what }),
    parts: step.build
      ? [{ icon: line("build") }]
      : [{ icon: line("levelUp"), level: step.toLevel }],
  };
}

/**
 * Le chantier en cours, dans la fiche : le marteau et le temps qui reste, puis l'heure de fin. La
 * phrase d'avant (« En construction · 24 min · fin : 16:08 ») reste à voix haute, en deux faits.
 */
export function buildingFacts(lang: Lang, endsAt: number, now: number, timeZone?: string): Fact[] {
  const d = formatDuration(endsAt - now, lang);
  return [
    {
      label: fillText(translate(lang, "fact.building"), { d }),
      parts: [{ icon: line("build") }, { icon: line("time"), text: d }],
    },
    doneAtFact(lang, endsAt, now, timeZone),
  ];
}

/** Les niveaux de cet organite qui attendent dans la file : l'icône de la file, chaque niveau. */
export function queuedHereFact(lang: Lang, levels: readonly number[]): Fact {
  return {
    // La liste dite à la façon de la langue, sans ponctuation écrite ici (F-07).
    label: fillText(translate(lang, "queue.here"), {
      n: new Intl.ListFormat(lang, { type: "unit" }).format(levels.map(String)),
    }),
    parts: [{ icon: line("queue") }, ...levels.map((level) => ({ level }))],
  };
}
