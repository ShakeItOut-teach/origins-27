/**
 * Les événements des zones en icônes et en chiffres (G-60) : la profondeur, la distance à votre
 * cellule (ou votre cellule, si vous y êtes), le temps qui reste. Le nom de l'événement et celui de
 * la zone restent écrits ; chaque fait garde sa phrase pour les lecteurs d'écran.
 */
import { cellDistance, depthAt, eventCovers, playerCell } from "@o27/core";
import type { PlayerState, ZoneEvent } from "@o27/core";
import { fillText } from "./researchTree";
import { legendOf, factIcons, line } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import { formatCountdown, formatDepth, translate } from "./text";
import type { Lang } from "./text";

/** La profondeur de l'événement : la flèche qui descend, les mètres. */
export function depthFact(lang: Lang, event: ZoneEvent): Fact {
  const n = formatDepth(depthAt(event.x, event.y), lang);
  return {
    label: fillText(translate(lang, "fact.depth"), { n }),
    parts: [{ icon: line("depth"), text: fillText(translate(lang, "label.depth"), { n }) }],
  };
}

/** Où il est : votre cellule si vous y êtes, sinon le trajet et le nombre de cases. */
export function whereFact(state: PlayerState, lang: Lang, event: ZoneEvent): Fact {
  const home = playerCell(state);
  if (eventCovers(event, home)) {
    return { label: translate(lang, "label.youAreIn"), parts: [{ icon: line("cell") }] };
  }
  const n = cellDistance(home, event);
  return {
    label: fillText(translate(lang, "label.cellsAway"), { n }),
    parts: [{ icon: line("route"), text: String(n) }],
  };
}

/** Le temps qui reste avant qu'il s'éteigne, derrière le chronomètre. */
export function leftFact(lang: Lang, ms: number): Fact {
  const d = formatCountdown(ms, lang);
  return {
    label: fillText(translate(lang, "fact.endsIn"), { d }),
    parts: [{ icon: line("time"), text: d }],
  };
}

/** La légende du « ? » de la liste, ou de la fiche d'un événement : les icônes montrées, une fois chacune. */
export function eventsLegend(
  state: PlayerState,
  lang: Lang,
  events: readonly ZoneEvent[],
): LegendEntry[] {
  return legendOf(
    lang,
    factIcons(
      events.flatMap((event) => [
        depthFact(lang, event),
        whereFact(state, lang, event),
        leftFact(lang, event.endsAt - state.now),
      ]),
    ),
    undefined,
    // Le trajet, ici, est celui qui mène à l'événement : ses mots le disent (le sens reste, G-04).
    { route: "legend.eventTrip" },
  );
}
