/**
 * La gravure des icônes (charte Atlas, § 7, « Illustration »). Une icône se décrit par des
 * formes simples, sur une grille de 48 points ; ce module en tire ce que le graveur ajouterait à
 * la main, dans l'ordre où il dessine :
 *
 * 1. le trait d'ombre : la forme à l'encre, décalée vers le bas à droite ;
 * 2. le papier : la forme remplie, qui cache ce qui est derrière ;
 * 3. le lavis : une teinte floue, décalée, qui déborde un peu ;
 * 4. les hachures du côté de l'ombre, plus serrées vers le bas, croisées au plus sombre ;
 * 5. le pointillé de la matière, plus serré vers le bord ;
 * 6. le contour.
 *
 * La lumière vient d'en haut à gauche : les hachures sont dans le bas à droite (x + y grand).
 * Tout est calculé une fois par icône, sans hasard : un tirage fixe donne le même pointillé.
 */

/** Les teintes de lavis : les quatre couleurs de la charte (§ 3), et « soft », le brun de l'encre douce. */
export type Wash = "prussian" | "madder" | "gamboge" | "verdigris" | "soft";

/** Une forme gravée : elle a son ombre, son papier et son contour. */
export interface Body {
  readonly kind: "body";
  readonly d: string;
  /** Le cadre de la forme, pour son pointillé : x0, y0, x1, y1. */
  readonly box?: readonly [number, number, number, number];
  readonly wash?: Wash;
  /** Les hachures commencent à x + y = `from` ; croisées à partir de `cross`. */
  readonly hatch?: { readonly from: number; readonly cross?: number };
  /** La densité du pointillé (points par 10 points carrés, avant le tri vers le bord). */
  readonly stipple?: number;
  /** L'épaisseur du contour : 2,3 au premier plan, moins pour un détail. */
  readonly line?: number;
  /** Une forme percée (un anneau) : le trou n'est pas rempli. */
  readonly holed?: boolean;
  /** Une forme posée sans papier : seulement son contour (une étiquette en filigrane). */
  readonly open?: boolean;
}

/** Un trait posé tel quel. */
export interface Stroke {
  readonly kind: "stroke";
  readonly d: string;
  readonly width: number;
  /** Rempli de papier (il cache ce qui est derrière) ou d'encre (un point, un œil). */
  readonly fill?: "paper" | "ink";
  /** Un trait de couleur plutôt qu'à l'encre : une croix garance, une coche vert-de-gris. */
  readonly tone?: "madder" | "verdigris";
  readonly dash?: string;
}

/** Une tache de lavis seule, sans trait : les bandes d'une bouée. */
export interface Blot {
  readonly kind: "blot";
  readonly d: string;
  readonly wash: Wash;
}

export type Layer = Body | Stroke | Blot;

/** Une forme gravée, prête à dessiner : ses hachures et son pointillé sont calculés. */
export interface EngravedBody extends Body {
  readonly hatchD: string;
  readonly stippleD: string;
}
export type Engraved = EngravedBody | Stroke | Blot;

const SIZE = 48;
/** L'écart des hachures en haut de l'ombre, et au plus serré. */
const HATCH_WIDE = 2.7;
const HATCH_TIGHT = 1.45;
const HATCH_SQUEEZE = 0.045;
const CROSS_STEP = 2.1;

const f = (n: number): string => String(Math.round(n * 100) / 100);

/** Les hachures « / » (x + y = c) à partir de `from` ; les « \ » au-delà de `cross`. */
export function hatchPath(from: number, cross?: number): string {
  const lines: string[] = [];
  let c = from;
  while (c < SIZE * 2) {
    const x1 = Math.max(0, c - SIZE);
    const y1 = Math.min(SIZE, c);
    lines.push(`M${f(x1)} ${f(y1)}L${f(y1)} ${f(x1)}`);
    c += Math.max(HATCH_TIGHT, HATCH_WIDE - (c - from) * HATCH_SQUEEZE);
  }
  if (cross !== undefined) {
    for (let d = -SIZE; d <= SIZE; d += CROSS_STEP) {
      const t0 = Math.max(0, -d, (cross - d) / 2);
      const t1 = Math.min(SIZE, SIZE - d);
      if (t1 > t0) lines.push(`M${f(t0 + d)} ${f(t0)}L${f(t1 + d)} ${f(t1)}`);
    }
  }
  return lines.join("");
}

/** Un tirage fixe (mulberry32) : le même pointillé à chaque dessin. */
function draws(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Le pointillé d'une forme : plus serré vers son bord, comme la matière vue au microscope. */
export function stipplePath(
  box: readonly [number, number, number, number],
  density: number,
  seed: number,
): string {
  const [x0, y0, x1, y1] = box;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = (x1 - x0) / 2;
  const ry = (y1 - y0) / 2;
  const next = draws(seed);
  const count = Math.round(((x1 - x0) * (y1 - y0) * density) / 10);
  const dots: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = x0 + next() * (x1 - x0);
    const y = y0 + next() * (y1 - y0);
    const edge = Math.min(1, Math.hypot((x - cx) / rx, (y - cy) / ry));
    if (next() < 0.1 + 0.9 * edge * edge) dots.push(`M${f(x)} ${f(y)}h.01`);
  }
  return dots.join("");
}

/** Le nombre tiré d'un nom : chaque icône a son propre pointillé. */
export function seedOf(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Grave les couches d'une icône. */
export function engrave(name: string, layers: readonly Layer[]): Engraved[] {
  const seed = seedOf(name);
  return layers.map((layer, index) => {
    if (layer.kind !== "body") return layer;
    const hatchD = layer.hatch === undefined ? "" : hatchPath(layer.hatch.from, layer.hatch.cross);
    const stippleD =
      layer.stipple === undefined || layer.box === undefined
        ? ""
        : stipplePath(layer.box, layer.stipple, seed + index);
    return { ...layer, hatchD, stippleD };
  });
}

// Les formes de base, en chemins SVG sur la grille de 48.

export const circle = (cx: number, cy: number, r: number): string =>
  `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;

export const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0z`;

/** Une étoile de `points` branches, la première vers `turn` degrés. */
export function star(
  [cx, cy]: readonly [number, number],
  outer: number,
  inner: number,
  points = 5,
  turn = -90,
): string {
  const corners: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const a = ((turn + (i * 180) / points) * Math.PI) / 180;
    const r = i % 2 === 0 ? outer : inner;
    corners.push(`${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`);
  }
  return `M${corners.join("L")}z`;
}

/** Des traits autour d'un centre, tous les `step` degrés : des graduations, des rayons. */
export function spokes(
  [cx, cy]: readonly [number, number],
  from: number,
  to: number,
  step: number,
  turn = 0,
): string {
  const out: string[] = [];
  for (let a = turn; a < 360 + turn; a += step) {
    const t = (a * Math.PI) / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    out.push(`M${f(cx + from * c)} ${f(cy + from * s)}L${f(cx + to * c)} ${f(cy + to * s)}`);
  }
  return out.join("");
}

/** Des points posés le long d'une ellipse : les perles d'un camée. */
export function beads(cx: number, cy: number, rx: number, ry: number, count: number): string {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2;
    out.push(`M${f(cx + rx * Math.cos(t))} ${f(cy + ry * Math.sin(t))}h.01`);
  }
  return out.join("");
}

/** Une feuille (une petite ellipse tournée), pour les lauriers et les pousses. */
export const leaf = (cx: number, cy: number, rx: number, ry: number, turn: number): string => {
  const t = (turn * Math.PI) / 180;
  const dx = rx * Math.cos(t);
  const dy = rx * Math.sin(t);
  return `M${f(cx - dx)} ${f(cy - dy)}a${f(rx)} ${f(ry)} ${f(turn)} 1 0 ${f(2 * dx)} ${f(2 * dy)}a${f(rx)} ${f(ry)} ${f(turn)} 1 0 ${f(-2 * dx)} ${f(-2 * dy)}z`;
};

/** Deux branches de laurier autour d'un point (le classement). */
export function laurel(cx: number, base: number, top: number, spread: number): string {
  const parts: string[] = [];
  for (const side of [-1, 1]) {
    const x0 = cx + side * spread * 0.55;
    const x1 = cx + side * spread;
    const x2 = cx + side * spread * 0.6;
    const y1 = (base + top) / 2 + 1;
    parts.push(`M${f(x0)} ${f(base)}Q${f(x1)} ${f(y1)} ${f(x2)} ${f(top)}`);
    for (const t of [0.16, 0.38, 0.6, 0.82]) {
      const u = 1 - t;
      const x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
      const y = u * u * base + 2 * u * t * y1 + t * t * top;
      const angle =
        (Math.atan2(
          2 * u * (y1 - base) + 2 * t * (top - y1),
          2 * u * (x1 - x0) + 2 * t * (x2 - x1),
        ) *
          180) /
        Math.PI;
      for (const turn of [-38, 38]) {
        const a = ((angle + turn) * Math.PI) / 180;
        parts.push(leaf(x + 1.5 * Math.cos(a), y + 1.5 * Math.sin(a), 1.9, 0.85, angle + turn));
      }
    }
  }
  return parts.join("");
}

// Les constructeurs de couches : une icône se lit comme une liste de gestes du graveur.

export const body = (d: string, rest: Omit<Body, "kind" | "d"> = {}): Body => ({
  kind: "body",
  d,
  ...rest,
});
export const stroke = (
  d: string,
  width: number,
  rest: Omit<Stroke, "kind" | "d" | "width"> = {},
): Stroke => ({
  kind: "stroke",
  d,
  width,
  ...rest,
});
export const blot = (d: string, wash: Wash): Blot => ({ kind: "blot", d, wash });
/** Un point d'encre plein : un noyau, un œil. */
export const dot = (cx: number, cy: number, r: number): Stroke =>
  stroke(circle(cx, cy, r), 0, { fill: "ink" });
