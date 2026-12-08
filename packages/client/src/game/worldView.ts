/**
 * Le cadrage de la carte de l'océan : où regarde le joueur et de combien il a reculé.
 * Ceci n'est que de l'affichage : aucune règle du jeu ne dépend de ces valeurs.
 */
import { oceanRadius } from "@o27/core";

export interface WorldCamera {
  /** Centre de la vue, en cases de l'océan. */
  readonly x: number;
  readonly y: number;
  /** Nombre de cases visibles d'un bord à l'autre de l'écran, dans son petit côté. */
  readonly span: number;
}

/** L'océan tient dans ce rayon, en cases (celui du moteur) : on ne peut pas se perdre plus loin. */
const EDGE = oceanRadius();

/** Limites du recul : au plus près, à l'ouverture, et l'océan entier, avec un peu de marge. */
export const SPAN = { min: 12, start: 30, max: 2 * EDGE + 12 } as const;
/** Au-delà de ce recul, organismes et gisements sont trop serrés pour être touchés du doigt. */
export const TOUCH_SPAN = 50;
/** En deçà de ce recul, rivaux et prédateurs portent leur nom ; au-delà, les noms se chevauchent. */
export const NAME_SPAN = 36;

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/**
 * De combien la vue peut dépasser le bord de l'océan, en part de la vue : une demi-vue, pour que
 * ce qui est au bord vienne au milieu de l'écran, loin des barres et du pouce (demande du
 * propriétaire, 08/12/2026).
 */
const OVERSHOOT = 0.5;

/**
 * Plus on recule, moins la vue peut s'écarter du centre : de très loin, l'océan est centré. Tant
 * que l'océan dépasse la vue, elle peut aller au-delà de son bord, d'au plus une demi-vue.
 */
function keepInside(camera: WorldCamera): WorldCamera {
  const slack = Math.max(0, Math.min(camera.span, 2 * EDGE - camera.span));
  const limit = Math.max(0, EDGE - camera.span / 2) + OVERSHOOT * slack;
  return { ...camera, x: clamp(camera.x, -limit, limit), y: clamp(camera.y, -limit, limit) };
}

/** Reculer (facteur > 1) ou s'approcher (facteur < 1). */
export function zoomCamera(camera: WorldCamera, factor: number): WorldCamera {
  return keepInside({ ...camera, span: clamp(camera.span * factor, SPAN.min, SPAN.max) });
}

/** Faire glisser la carte ; le déplacement est donné en part de la largeur de la lame. */
export function panCamera(camera: WorldCamera, dx: number, dy: number): WorldCamera {
  return keepInside({
    ...camera,
    x: camera.x - dx * camera.span,
    y: camera.y - dy * camera.span,
  });
}

/**
 * Position d'une case à l'écran, de 0 à 1 dans chaque sens (0,5 ; 0,5 = le centre de la vue).
 * `aspect` est la hauteur de l'écran divisée par sa largeur : une case reste carrée, et le
 * recul se compte toujours dans le petit côté.
 */
export function project(
  camera: WorldCamera,
  column: number,
  row: number,
  aspect = 1,
): { readonly x: number; readonly y: number } {
  const wide = aspect >= 1 ? camera.span : camera.span / aspect;
  const high = aspect >= 1 ? camera.span * aspect : camera.span;
  return {
    x: 0.5 + (column - camera.x) / wide,
    y: 0.5 + (row - camera.y) / high,
  };
}

/**
 * Une case à l'écran, à condition qu'elle soit dans la vue et loin des bords : là où un bouton
 * ou une étiquette peut se poser sans déborder. `null` sinon.
 */
export function visibleSpot(
  camera: WorldCamera,
  column: number,
  row: number,
  aspect = 1,
): { readonly x: number; readonly y: number } | null {
  const point = project(camera, column, row, aspect);
  return point.x < 0.04 || point.x > 0.96 || point.y < 0.04 || point.y > 0.96 ? null : point;
}

/**
 * L'inverse de `project` : la case sous un point de l'écran, donné de 0 à 1 dans chaque sens.
 * Sert à choisir une case de l'océan du bout du doigt.
 */
export function cellAtPoint(
  camera: WorldCamera,
  fx: number,
  fy: number,
  aspect = 1,
): { readonly x: number; readonly y: number } {
  const wide = aspect >= 1 ? camera.span : camera.span / aspect;
  const high = aspect >= 1 ? camera.span * aspect : camera.span;
  return {
    x: Math.round(camera.x + (fx - 0.5) * wide),
    y: Math.round(camera.y + (fy - 0.5) * high),
  };
}

/**
 * Le point d'un cercle de profondeur le plus proche du centre de la vue : c'est là que l'on
 * écrit sa profondeur, pour qu'elle reste lisible où que l'on regarde.
 */
export function labelSpot(
  camera: WorldCamera,
  radius: number,
  aspect = 1,
): { readonly x: number; readonly y: number } {
  const length = Math.hypot(camera.x, camera.y);
  const ux = length < 1 ? 0 : camera.x / length;
  const uy = length < 1 ? -1 : camera.y / length;
  return project(camera, ux * radius, uy * radius, aspect);
}

/** Centrer la vue sur une case (« Aller à »), sans changer le recul ni sortir de l'océan. */
export function centerCamera(
  camera: WorldCamera,
  spot: { readonly x: number; readonly y: number },
): WorldCamera {
  return keepInside({ ...camera, x: spot.x, y: spot.y });
}

export interface RulerTick {
  /** La coordonnée de la graduation, en cases. */
  readonly value: number;
  /** Sa place à l'écran, de 0 à 1, le long du bord. */
  readonly at: number;
}

/** Les pas possibles entre deux graduations, du plus serré au plus large. */
const RULER_STEPS = [5, 10, 20, 50] as const;
/** Moins de six graduations dans le petit côté : elles restent lisibles sur un téléphone. */
const RULER_MAX = 6;
/** Les graduations trop près d'un coin se cachent sous les boutons : on ne les écrit pas. */
const RULER_MARGIN = 0.05;
/** La carte n'est jamais plus de cinq fois plus haute que large, ni l'inverse. */
const ASPECT_LIMIT = 5;

function ticksAlong(center: number, extent: number, step: number): RulerTick[] {
  const ticks: RulerTick[] = [];
  const first = Math.ceil((center - extent / 2) / step) * step;
  for (let value = first; value <= center + extent / 2; value += step) {
    const at = 0.5 + (value - center) / extent;
    if (at > RULER_MARGIN && at < 1 - RULER_MARGIN)
      ticks.push({ value: value === 0 ? 0 : value, at });
  }
  return ticks;
}

/**
 * Les graduations des bords de la carte : en haut, les colonnes (est-ouest) ; à gauche, les
 * rangées (nord-sud). Le pas suit le recul, pour qu'elles ne se chevauchent jamais.
 */
export function rulerTicks(
  camera: WorldCamera,
  aspect = 1,
): {
  readonly step: number;
  readonly columns: readonly RulerTick[];
  readonly rows: readonly RulerTick[];
} {
  const step = RULER_STEPS.find((one) => camera.span / one < RULER_MAX) ?? RULER_STEPS[3];
  // Une carte pas encore mesurée (hauteur nulle) ne doit pas donner une étendue infinie.
  const ratio = Number.isFinite(aspect)
    ? Math.min(ASPECT_LIMIT, Math.max(1 / ASPECT_LIMIT, aspect))
    : 1;
  const wide = ratio >= 1 ? camera.span : camera.span / ratio;
  const high = ratio >= 1 ? camera.span * ratio : camera.span;
  return {
    step,
    columns: ticksAlong(camera.x, wide, step),
    rows: ticksAlong(camera.y, high, step),
  };
}
