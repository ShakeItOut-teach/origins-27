/**
 * Le cœur de la cellule : le noyau, le cytoplasme autour de lui, et les réglages du joueur.
 * MAQUETTE (branche cellule-coeur, jamais sur main sans l'accord du propriétaire) : la variante
 * et les réglages sont lus dans « o27.maquette.cellule ».
 */
import type { OrganelleId } from "@o27/data";
import type { Graphics } from "pixi.js";
import { BONE, LIGHT, WASH, castShadow, roundVolume } from "./engrave";
import { PLATE, blend } from "./plate";

/** Ce que reçoivent les dessins du cœur. */
export interface CoreView {
  readonly cx: number;
  readonly cy: number;
  readonly base: number;
  readonly t: number;
  /** Le Noyau exprime-t-il une évolution ? */
  readonly researching: boolean;
  readonly place: (id: OrganelleId) => { x: number; y: number };
  readonly shown: (id: OrganelleId) => boolean;
}

/** Le noyau de la cellule, selon la variante choisie. */
export function drawNucleus(g: Graphics, view: CoreView): void {
  if (MOCK.core === "now") {
    drawNucleusToday(g, view);
    return;
  }
  const { cx, cy, base, t, researching } = view;
  const nx = cx + base * 0.03 * Math.sin(t * 0.5);
  const ny = cy + base * 0.03 * Math.cos(t * 0.4);
  const nr = base * (MOCK.core === "medallion" ? 0.23 : 0.27);
  const beat = researching ? 0.06 * Math.sin(t * 4) : 0.025 * Math.sin(t * 2.2);
  const at = { nx, ny, nr, t, beat };
  if (MOCK.core === "threads") drawThreads(g, view, at);
  castShadow(g, nx, ny, nr, 0.7);
  if (MOCK.core === "paper") {
    drawPaperCore(g, at);
    return;
  }
  drawDarkCore(g, at);
  if (MOCK.core === "medallion") drawMedallionRing(g, at);
}

/** Le noyau d'aujourd'hui : une double enveloppe percée de pores, la chromatine, le nucléole. */
function drawNucleusToday(g: Graphics, { cx, cy, base, t, researching }: CoreView): void {
  const nx = cx + base * 0.04 * Math.sin(t * 0.5);
  const ny = cy + base * 0.04 * Math.cos(t * 0.4);
  const nr = base * 0.25;
  const nucleus = BONE;
  castShadow(g, nx, ny, nr, 0.6);
  g.circle(nx, ny, nr)
    .fill({ color: PLATE.ground, alpha: 0.7 })
    .stroke({ width: 1.6, color: nucleus, alpha: 0.95 });
  g.circle(nx, ny, nr).fill({ color: WASH.madder, alpha: 0.3 });
  roundVolume(g, nx, ny, nr);
  g.circle(nx, ny, nr * 0.9).stroke({ width: 1, color: nucleus, alpha: 0.4 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.05;
    g.circle(
      nx + Math.cos(a) * nr * 0.95,
      ny + Math.sin(a) * nr * 0.95,
      Math.max(0.9, nr * 0.05),
    ).fill({ color: nucleus, alpha: 0.85 });
  }
  // La chromatine : des filaments emmêlés qui bougent à peine.
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.2 * Math.sin(t * 0.3 + i);
    const x1 = nx + Math.cos(a) * nr * 0.65;
    const y1 = ny + Math.sin(a) * nr * 0.65;
    const x2 = nx + Math.cos(a + 2.2) * nr * 0.6;
    const y2 = ny + Math.sin(a + 2.2) * nr * 0.6;
    g.moveTo(x1, y1).bezierCurveTo(
      nx + Math.cos(a + 0.9) * nr * 0.2,
      ny + Math.sin(a + 0.9) * nr * 0.75,
      nx + Math.cos(a + 1.4) * nr * 0.7,
      ny + Math.sin(a + 1.4) * nr * 0.1,
      x2,
      y2,
    );
  }
  g.stroke({ width: 1, color: nucleus, alpha: 0.4 });
  // Le nucléole bat quand le Noyau exprime une évolution.
  const expressing = researching ? 0.2 * Math.sin(t * 4) : 0;
  g.circle(nx + nr * 0.25, ny - nr * 0.2, nr * (0.27 + expressing * 0.3)).fill({
    color: nucleus,
    alpha: 0.55 + expressing,
  });
}

/** Le pointillé du cytoplasme, ou ses écailles, ou ses stries ; une clairière autour du noyau. */
export function drawGrains(
  g: Graphics,
  {
    cx,
    cy,
    base,
    t,
    grains,
  }: {
    readonly cx: number;
    readonly cy: number;
    readonly base: number;
    readonly t: number;
    readonly grains: readonly {
      readonly angle: number;
      readonly distance: number;
      readonly r: number;
    }[];
  },
): void {
  for (const grain of grains) {
    if (MOCK.core !== "now" && grain.distance < 0.36) continue;
    const angle = grain.angle + t * 0.025 * (1.4 - grain.distance);
    const gx = cx + Math.cos(angle) * base * grain.distance;
    const gy = cy + Math.sin(angle) * base * grain.distance;
    const size = Math.max(0.7, base * grain.r);
    if (MOCK.pattern === "scales") {
      g.moveTo(gx - size * 2.2, gy)
        .arc(gx, gy, size * 2.2, Math.PI, 0)
        .stroke({ width: 0.8, color: BONE, alpha: 0.22 + grain.r * 25 });
    } else if (MOCK.pattern === "streaks") {
      g.moveTo(gx - Math.sin(angle) * size * 3, gy + Math.cos(angle) * size * 3)
        .lineTo(gx + Math.sin(angle) * size * 3, gy - Math.cos(angle) * size * 3)
        .stroke({ width: 0.8, color: BONE, alpha: 0.22 + grain.r * 25 });
    } else {
      g.circle(gx, gy, size).fill({ color: BONE, alpha: 0.3 + grain.r * 40 });
    }
  }
}

/** La taille de la Vacuole : aujourd’hui elle grossit sans fin ; ensuite, jamais plus que le noyau. */
export function vacuoleScale(level: number): number {
  return MOCK.core === "now" ? 0.15 + 0.008 * level : Math.min(0.19, 0.13 + 0.006 * level);
}

/**
 * MAQUETTE (branche cellule-coeur, jamais sur main sans l'accord du propriétaire) : le cœur de
 * la cellule et ses réglages, lus dans « o27.maquette.cellule ».
 */
export interface Mock {
  readonly core: "now" | "paper" | "medallion" | "threads";
  readonly wash: number | null;
  readonly shape: "round" | "oval" | "lobed";
  readonly align: boolean;
  readonly pattern: "dots" | "scales" | "streaks";
}
export const MOCK: Mock = (() => {
  const plain: Mock = { core: "now", wash: null, shape: "round", align: false, pattern: "dots" };
  try {
    const raw = globalThis.localStorage.getItem("o27.maquette.cellule");
    return raw ? { ...plain, ...(JSON.parse(raw) as Partial<Mock>) } : plain;
  } catch {
    return plain;
  }
})();
/** Les angles des médaillons de la couronne (slots.ts), pour que chaque dessin soit en face du sien. */
export const SLOT_ANGLE: Readonly<Record<OrganelleId, number>> = {
  wall: -Math.PI / 2,
  vacuole: Math.atan2(18.6 - 50, 76.4 - 50),
  golgi: Math.atan2(42.9 - 50, 90.4 - 50),
  ribosome: Math.atan2(70.5 - 50, 85.5 - 50),
  nursery: Math.atan2(88.5 - 50, 64 - 50),
  receptor: Math.atan2(88.5 - 50, 36 - 50),
  lysosome: Math.atan2(70.5 - 50, 14.5 - 50),
  cilia: Math.atan2(42.9 - 50, 9.6 - 50),
  nucleus: 0,
  mitochondrion: Math.atan2(18.6 - 50, 23.6 - 50),
};
/** La forme du noyau : rond, ovale ou lobé. */
function nucleusOutline(x: number, y: number, r: number, scale = 1): number[] {
  const points: number[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    let rx = r * scale;
    let ry = r * scale;
    if (MOCK.shape === "oval") {
      rx *= 1.14;
      ry *= 0.86;
    }
    const lobes = MOCK.shape === "lobed" ? 1 + 0.09 * Math.sin(3 * a + 0.6) : 1;
    points.push(x + Math.cos(a) * rx * lobes, y + Math.sin(a) * ry * lobes);
  }
  return points;
}

const INK = PLATE.ink;
const CORE_IDS: readonly OrganelleId[] = [
  "mitochondrion",
  "vacuole",
  "cilia",
  "ribosome",
  "nursery",
  "wall",
  "golgi",
  "lysosome",
  "receptor",
];

/** Où est le noyau, sa taille, et son battement. */
interface CoreAt {
  readonly nx: number;
  readonly ny: number;
  readonly nr: number;
  readonly t: number;
  readonly beat: number;
}

/** Le cytosquelette : un fil pointillé du noyau à chaque organite bâti, qui avance vers lui. */
function drawThreads(g: Graphics, view: CoreView, { nx, ny, nr, t }: CoreAt): void {
  for (const id of CORE_IDS) {
    if (!view.shown(id)) continue;
    const to = view.place(id);
    const dx = to.x - nx;
    const dy = to.y - ny;
    const length = Math.hypot(dx, dy);
    const steps = Math.floor((length - nr * 1.1) / 4);
    for (let i = 0; i < steps; i++) {
      const along = (nr * 1.1 + i * 4 + ((t * 5) % 4)) / length;
      g.circle(nx + dx * along, ny + dy * along, 1.4).fill({ color: BONE, alpha: 0.7 });
    }
  }
}

/** Le noyau de papier : le seul corps clair de la planche, comme la terre ferme. */
function drawPaperCore(g: Graphics, { nx, ny, nr, t, beat }: CoreAt): void {
  g.poly(nucleusOutline(nx + nr * 0.1, ny + nr * 0.12, nr, 1.04), true).fill({
    color: WASH.madder,
    alpha: 0.55,
  });
  g.poly(nucleusOutline(nx, ny, nr), true)
    .fill({ color: PLATE.paper, alpha: 1 })
    .stroke({ width: 2.4, color: BONE, alpha: 1 });
  g.poly(nucleusOutline(nx + nr * 0.06, ny + nr * 0.08, nr, 0.93), true).fill({
    color: WASH.madder,
    alpha: 0.32,
  });
  // Les hachures, du côté de l'ombre, à l'encre.
  for (let line = 0; line < 9; line++) {
    const a = LIGHT + Math.PI - 0.9 + line * 0.225;
    const deep = 0.32 * Math.cos((line - 4) * 0.3);
    g.moveTo(nx + Math.cos(a) * nr * 0.92, ny + Math.sin(a) * nr * 0.92).lineTo(
      nx + Math.cos(a) * nr * (0.92 - deep),
      ny + Math.sin(a) * nr * (0.92 - deep),
    );
  }
  g.stroke({ width: 0.9, color: INK, alpha: 0.55 });
  g.poly(nucleusOutline(nx, ny, nr, 0.88), true).stroke({ width: 1, color: INK, alpha: 0.5 });
  pores(g, { nx, ny, nr, t, beat }, 14, INK);
  chromatin(g, { nx, ny, nr, t, beat }, INK, 0.6);
  // Le nucléole : une tache de garance foncée, au trait, qui bat doucement.
  g.ellipse(nx + nr * 0.18, ny - nr * 0.12, nr * (0.24 + beat), nr * (0.18 + beat))
    .fill({ color: blend(WASH.madder, INK, 0.45), alpha: 0.85 })
    .stroke({ width: 1, color: INK, alpha: 0.7 });
}

/** Le noyau sombre, mais cerné d'os et éclairé de l'intérieur. */
function drawDarkCore(g: Graphics, at: CoreAt): void {
  const { nx, ny, nr, beat } = at;
  g.poly(nucleusOutline(nx, ny, nr), true)
    .fill({ color: PLATE.ground, alpha: 0.85 })
    .stroke({ width: 2, color: BONE, alpha: 1 });
  g.poly(nucleusOutline(nx, ny, nr), true).fill({ color: WASH.madder, alpha: 0.42 });
  roundVolume(g, nx, ny, nr, 1);
  g.poly(nucleusOutline(nx, ny, nr, 0.9), true).stroke({ width: 1, color: BONE, alpha: 0.55 });
  pores(g, at, 12, BONE);
  chromatin(g, at, BONE, 0.75);
  g.circle(nx + nr * 0.22, ny - nr * 0.18, nr * (0.3 + beat)).fill({ color: BONE, alpha: 0.9 });
}

/** Un médaillon : double filet et graduations, comme l'objectif du microscope. */
function drawMedallionRing(g: Graphics, { nx, ny, nr }: CoreAt): void {
  g.circle(nx, ny, nr * 1.16).stroke({ width: 1.2, color: BONE, alpha: 0.85 });
  g.circle(nx, ny, nr * 1.34).stroke({ width: 1.2, color: BONE, alpha: 0.85 });
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const from = nr * (i % 4 === 0 ? 1.16 : 1.22);
    g.moveTo(nx + Math.cos(a) * from, ny + Math.sin(a) * from).lineTo(
      nx + Math.cos(a) * nr * 1.34,
      ny + Math.sin(a) * nr * 1.34,
    );
  }
  g.stroke({ width: 0.9, color: BONE, alpha: 0.6 });
}

/** Les pores de l'enveloppe. */
function pores(g: Graphics, { nx, ny, nr, t }: CoreAt, count: number, color: number): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + t * 0.05;
    g.circle(
      nx + Math.cos(a) * nr * 0.94,
      ny + Math.sin(a) * nr * 0.94,
      Math.max(1, nr * 0.045),
    ).fill({
      color,
      alpha: 0.85,
    });
  }
}

/** La chromatine : des filaments emmêlés qui bougent à peine. */
function chromatin(g: Graphics, { nx, ny, nr, t }: CoreAt, color: number, alpha: number): void {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.4 + 0.2 * Math.sin(t * 0.3 + i);
    g.moveTo(nx + Math.cos(a) * nr * 0.65, ny + Math.sin(a) * nr * 0.65).bezierCurveTo(
      nx + Math.cos(a + 0.9) * nr * 0.2,
      ny + Math.sin(a + 0.9) * nr * 0.75,
      nx + Math.cos(a + 1.4) * nr * 0.7,
      ny + Math.sin(a + 1.4) * nr * 0.1,
      nx + Math.cos(a + 2.2) * nr * 0.6,
      ny + Math.sin(a + 2.2) * nr * 0.6,
    );
  }
  g.stroke({ width: 1.1, color, alpha });
}

/** Jusqu’où les organites s’écartent du centre : un peu plus loin, pour laisser la clairière. */
export const SPREAD = MOCK.core === "now" ? { x: 0.56, y: 0.5 } : { x: 0.6, y: 0.56 };
