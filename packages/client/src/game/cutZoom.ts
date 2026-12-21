/**
 * Le zoom de la coupe et sa règle (ADR 0143, réponse du propriétaire du 20/12/2026 : « On garde
 * le 12345 ») : de combien on s'approche, ce que la coupe montre à chaque recul, et les
 * graduations qui mesurent la distance à votre cellule. La logique est celle de l'ancienne carte
 * de l'océan (retirée, voir ADR 0143, « Ce qui disparaît »), comptée en points par case au lieu
 * de cases par écran.
 * Ceci n'est que de l'affichage : aucune règle du jeu ne dépend de ces valeurs.
 */

/** Points d'écran par case : au plus près, à l'ouverture (téléphone, écran large). */
export const ZOOM = { max: 44, phone: 32, wide: 34 } as const;
/** Au plus loin : toute la coupe tient dans la hauteur de l'écran, sans descendre sous ceci. */
const FLOOR = 3;
/** Un cran de zoom : bouton, molette, touche. */
export const ZOOM_STEP = 1.5;

/** Ce que la coupe montre à ce recul : gravures et noms, gravures seules, ou des points. */
export type ZoomLevel = "near" | "mid" | "far";

/**
 * De près, gravure (76 points) et nom (près de 200 points de large) : il faut l'écart des cibles
 * (`ROOM` de `cutLayout.ts`, 6 cases de côté, 4,5 en hauteur) à 30 points par case au moins.
 */
const NEAR = 30;
/** Plus loin, la gravure seule (48 points) : 4,5 cases × 12 points. En deçà, un point. */
const MID = 12;

/** Le recul le plus grand : toute la hauteur de la coupe dans l'écran. */
export function zoomFloor(height: number, cases: number): number {
  return Math.min(ZOOM.max, Math.max(FLOOR, height / Math.max(1, cases)));
}

/** Un cran de molette (avec Ctrl, le pincement d'un pavé tactile) : un peu plus près, ou plus loin. */
export const WHEEL_STEP = 1.15;

/** Les touches + (ou =, la même touche sans Maj) et − : un cran de zoom ; une autre touche, rien. */
export function keyZoomFactor(key: string): number | null {
  if (key === "+" || key === "=") return ZOOM_STEP;
  return key === "-" ? 1 / ZOOM_STEP : null;
}

/** La molette ne zoome qu'avec Ctrl ou Cmd ; seule, elle fait défiler (le navigateur). */
export function wheelZoomFactor(wheel: {
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly deltaY: number;
}): number | null {
  if (!wheel.ctrlKey && !wheel.metaKey) return null;
  return wheel.deltaY > 0 ? 1 / WHEEL_STEP : WHEEL_STEP;
}

/** Deux doigts : l'écart d'avant et celui d'aujourd'hui donnent le zoom ; sans écart d'avant, rien. */
export function pinchFactor(before: number, now: number): number | null {
  return before > 0 && now > 0 ? now / before : null;
}

/** S'approcher (facteur > 1) ou reculer (facteur < 1), sans dépasser les bornes. */
export function zoomBy(k: number, factor: number, floor: number): number {
  return Math.max(floor, Math.min(ZOOM.max, k * factor));
}

export function zoomLevel(k: number): ZoomLevel {
  if (k >= NEAR) return "near";
  return k >= MID ? "mid" : "far";
}

/** Garder sous le même point de l'écran le même point de la coupe, quand le zoom change. */
export function anchoredScroll(scroll: number, at: number, before: number, after: number): number {
  return Math.max(0, ((scroll + at) / before) * after - at);
}

export interface RulerTick {
  /** La distance à votre cellule, en cases. */
  readonly value: number;
  /** Sa place à l'écran, de 0 à 1, le long du bord. */
  readonly at: number;
}

/** Les pas possibles entre deux graduations, du plus serré au plus large. */
const RULER_STEPS = [2, 5, 10, 20, 50] as const;
/** Au moins ce nombre de points entre deux graduations : lisibles sur un téléphone. */
const RULER_GAP = 64;
/** Les graduations trop près d'un bord se cachent sous les boutons : on ne les écrit pas. */
const RULER_MARGIN = 0.06;

/**
 * Les graduations d'un bord : la distance à votre cellule, de part et d'autre d'elle. `from` est
 * la distance, en cases, du bord de l'écran à votre cellule ; `extent` la longueur du bord.
 */
export function rulerTicks(from: number, extent: number, k: number): readonly RulerTick[] {
  const step = RULER_STEPS.find((one) => one * k >= RULER_GAP) ?? RULER_STEPS[4];
  const ticks: RulerTick[] = [];
  const first = Math.ceil(from / step) * step;
  for (let value = first; value <= from + extent; value += step) {
    const at = (value - from) / extent;
    if (at > RULER_MARGIN && at < 1 - RULER_MARGIN) ticks.push({ value: Math.abs(value), at });
  }
  return ticks;
}
