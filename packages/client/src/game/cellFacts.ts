/**
 * La Cellule dite en icônes et en chiffres (règle G-60, « en règle générale ») : un organite par sa
 * gravure et son niveau en pilule, une durée par le chronomètre, l'heure de fin par le cadran, un
 * prix par le signe de chaque ressource. Chaque fait garde sa phrase pour les lecteurs d'écran.
 */
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { doneAtText } from "./doneAt";
import { line, organelleIcon } from "./facts";
import type { Fact } from "./facts";
import type { NextStep } from "./slideSteps";
import { fillText, formatAmount, formatDuration, formatTimer, translate } from "./text";
import type { Lang } from "./text";

/** L'organite et son niveau : sa gravure, puis le niveau en pilule (G-06). */
export function organelleFact(lang: Lang, id: OrganelleId, level: number): Fact {
  return {
    label: organelleNamed(lang, id, level),
    parts: [{ icon: organelleIcon(id), level }],
  };
}

/** Ce que dit un organite à voix haute : « Noyau, niveau 3 », ou « Noyau, à construire ». */
export function organelleNamed(lang: Lang, id: OrganelleId, level: number): string {
  const name = translate(lang, `organelle.${id}.name`);
  if (level === 0) return fillText(translate(lang, "slide.organelleNew"), { o: name });
  return fillText(translate(lang, "slide.organelle"), { o: name, n: level });
}

/** Une phrase sur un organite, et ses chantiers en file s'il en a. */
export function withQueue(lang: Lang, said: string, queued: number): string {
  if (queued === 0) return said;
  return fillText(translate(lang, "slide.withQueue"), { o: said, n: queued });
}

/**
 * Un organite de la lame à voix haute : son nom, son niveau, le temps qui reste à son chantier
 * (`left`, le minuteur à voix haute, `spokenLeft`, jamais sous la minute, ou `null`), ses chantiers
 * en file ; l'ordre de sa pastille.
 */
export function slotSpoken(
  lang: Lang,
  slot: { readonly id: OrganelleId; readonly level: number; readonly queued: number },
  left: string | null = null,
): string {
  const named = organelleNamed(lang, slot.id, slot.level);
  const said =
    left === null ? named : fillText(translate(lang, "slide.withTimer"), { o: named, t: left });
  return withQueue(lang, said, slot.queued);
}

/** Le temps qui reste au chantier, en millisecondes, s'il se montre à ce palier ; sinon `null`. */
function leftMs(slot: { readonly endsAt: number | null }, now: number, timers: boolean) {
  return slot.endsAt === null || !timers ? null : slot.endsAt - now;
}

/** Le minuteur d'un chantier, d'une seule unité (« 12 min »), s'il se montre à ce palier ; sinon `null`. */
export function buildLeft(
  lang: Lang,
  slot: { readonly endsAt: number | null },
  now: number,
  timers: boolean,
): string | null {
  const ms = leftMs(slot, now, timers);
  return ms === null ? null : formatTimer(ms, lang);
}

/** Une minute : la voix ne compte pas plus fin. */
const SPOKEN_STEP = 60_000;

/**
 * Le même minuteur, à voix haute (règle F-11) : jamais sous la minute. Compté à la seconde, le nom
 * du bouton qui a le focus changerait chaque seconde, et un lecteur d'écran le relirait en boucle ;
 * « 1 min » reste jusqu'à la fin. La pastille, muette, garde les secondes.
 */
export function spokenLeft(
  lang: Lang,
  slot: { readonly endsAt: number | null },
  now: number,
  timers: boolean,
): string | null {
  const ms = leftMs(slot, now, timers);
  return ms === null ? null : formatTimer(Math.max(ms, SPOKEN_STEP), lang);
}

/**
 * Le minuteur et la file ne font-ils qu'une pastille ? En chantier (`left`), avec d'autres
 * chantiers en file, là où elle a son eau (`room`, game/slideLayout.ts) (ADR 0152, décision 15).
 */
export function joinedMarks(left: string | null, queued: number, room: boolean): boolean {
  return left !== null && queued > 0 && room;
}

/** Les niveaux de cet organite qui attendent dans la file, dans l'ordre. */
export function queuedLevels(state: PlayerState, id: OrganelleId): number[] {
  return state.buildQueue.filter((entry) => entry.organelle === id).map((entry) => entry.toLevel);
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
