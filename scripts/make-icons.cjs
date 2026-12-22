// Fabrique les icônes du jeu (écran d'accueil, écran de lancement, onglet) dans la charte v3
// (docs/identite/charte.md, ADR 0155) : la cellule du jeu, dessinée comme sur la lame
// (packages/client/src/cell/draw.ts et core.ts), posée sur l'eau sombre, et autour d'elle les
// rayons de la première icône, tracés en os. Le propriétaire a choisi cette icône, « A2 », le
// 22/12/2026.
// Aucune bibliothèque : le dessin est une liste de formes ; chaque PNG est calculé point par point
// (seize mesures par point, pour des bords doux), et la version vectorielle (icon.svg) est écrite
// à partir de la même liste.
// À relancer si l'icône change : `node scripts/make-icons.cjs`. Un test vérifie que les fichiers du
// dépôt sont exactement ceux que ce script fabrique (packages/client/src/theme/icons.test.ts).
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { rng } = require("./identite/gravure.cjs");

const OUT = path.resolve(__dirname, "..", "packages", "client", "public", "icons");
const TOKENS_CSS = fs.readFileSync(
  path.resolve(__dirname, "..", "packages", "client", "src", "theme", "tokens.css"),
  "utf8",
);

/** La valeur d'un jeton de tokens.css : il doit y être écrit une fois, et une seule. */
function token(name) {
  const found = [...TOKENS_CSS.matchAll(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`, "g"))];
  if (found.length !== 1) throw new Error(`${name} : ${found.length} valeurs dans tokens.css`);
  return found[0][1].trim();
}

/** Les couleurs, chacune lue dans son jeton (packages/client/src/theme/tokens.css). */
const TOKENS = Object.fromEntries(
  Object.entries({
    plate: "--plate",
    bone: "--bone",
    plateMadder: "--plate-madder",
    shadow: "--plate-shadow",
  }).map(([key, name]) => [key, { token: name, hex: token(name) }]),
);

/**
 * L'eau de la lame : `--slide-water`, un dégradé rond, plus clair un peu au-dessus du milieu.
 * Le centre (x, y) et la fin du dégradé (`stop`) sont en part de l'icône ; `far` est la distance
 * du centre au coin le plus loin, que le dégradé prend pour 100 %.
 */
const WATER = (() => {
  const css = token("--slide-water");
  const parts =
    /^radial-gradient\(circle at ([\d.]+)% ([\d.]+)%, (#[0-9a-f]+), (#[0-9a-f]+) ([\d.]+)%\)$/i.exec(
      css,
    );
  if (parts === null) throw new Error(`--slide-water : dégradé inattendu, ${css}`);
  const [x, y, stop] = [parts[1], parts[2], parts[5]].map((value) => Number(value) / 100);
  const [inner, outer] = [parts[3], parts[4]];
  return {
    token: "--slide-water",
    inner,
    outer,
    x,
    y,
    stop,
    far: Math.hypot(Math.max(x, 1 - x), Math.max(y, 1 - y)),
    css: `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${inner}, ${outer} ${stop * 100}%)`,
  };
})();
/** La teinte de la cellule : le pigment violet du nuancier (PIGMENT_HUES de packages/data). */
const PIGMENT = { id: "violet", hue: 280 };

/**
 * Les mesures de la cellule du jeu, recopiées parce que le script ne lit pas le TypeScript ;
 * `theme/icons.test.ts` les compare à leur source. `core` : `CORE` de cell/core.ts ; `light`,
 * `shadow` : cell/engrave.ts ; `membrane` : `MEMBRANE_WAVES` de cell/membrane.ts ; `tints` :
 * `CELL_TINTS` de cell/plate.ts.
 */
const CELL = {
  core: {
    nucleus: 0.23,
    innerRing: 1.16,
    outerRing: 1.34,
    ticks: 48,
    shortTick: 1.22,
    vesicle: 2.24,
    grain: { min: 0.004, spread: 0.007 },
    clearing: 0.4,
    drift: 0.03,
    stroke: { vesicle: 0.8, ring: 1.2 },
  },
  light: (-135 * Math.PI) / 180,
  shadow: { x: 0.07, y: 0.09 },
  membrane: [
    { amplitude: 0.04, lobes: 3, speed: 0.9 },
    { amplitude: 0.025, lobes: 5, speed: -1.3 },
    { amplitude: 0.012, lobes: 9, speed: 2.1 },
  ],
  tints: {
    glow: { shift: 0, saturation: 0.22, lightness: 0.88 },
    wash: { shift: 0, saturation: 0.4, lightness: 0.42 },
    spot: { shift: 40, saturation: 0.45, lightness: 0.62 },
  },
};
const LIGHT = CELL.light;
const SHADOW = CELL.shadow;
const CORE = CELL.core;
/** Le rayon de la cellule sur la lame d'un téléphone, en points : les traits gardent ce poids. */
const LIVE_RADIUS = 56;
/**
 * L'instant figé de la membrane, qui ondule dans le jeu, et des pores et de la chromatine du
 * noyau. La place du noyau, elle, est celle de l'instant 0 (voir `cell()`).
 */
const MOMENT = 2;

/**
 * Les rayons de la première icône (ADR 0013) : 72 rayons, qui partent à 1,15 fois le rayon de
 * l'objectif ; un sur deux file jusqu'au bord, les autres s'arrêtent à 1,34 + (n mod 6) × 0,03 ;
 * épaisseur : 0,022 fois l'objectif. L'objectif suit la cellule : 0,37 pour une cellule de 0,355.
 * L'onglet (icon.svg) n'en garde que 24, un sur trois (choix du propriétaire : « mettons 24 traits
 * pour le petit onglet de navigateur ») ; ils y sont plus épais pour rester nets à 32 points (choix
 * de Claude, pas du propriétaire).
 */
const RAYS = { count: 72, from: 1.15, width: 0.022, alpha: 0.55, lensPerCell: 0.37 / 0.355 };
const TAB_RAYS = { every: 3, width: 0.016 };

const rgb = (hex) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, (c) => c + c) : hex;
  const n = parseInt(full.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** Couleur HSL (teinte en degrés, saturation et lumière de 0 à 1), comme `hsl` de cell/plate.ts. */
function hsl(h, s, l) {
  const hue = (((h % 360) + 360) % 360) / 60;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const m = l - chroma / 2;
  const [r, g, b] =
    hue < 1
      ? [chroma, x, 0]
      : hue < 2
        ? [x, chroma, 0]
        : hue < 3
          ? [0, chroma, x]
          : hue < 4
            ? [0, x, chroma]
            : hue < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  return toHex([r, g, b].map((v) => (v + m) * 255));
}

/** Une teinte de la cellule (`CELL.tints`), pour la couleur `hue`, comme `cellTint` de cell/plate.ts. */
const tint = (hue, { shift, saturation, lightness }) => hsl(hue + shift, saturation, lightness);

// ——— Le dessin : une liste de formes, en part de la taille de l'icône (de 0 à 1). ———
// Une forme est un rond (`circle`) ou une ligne de points (`line`, fermée ou non).
// Une opération remplit ou trace des formes : { fill | stroke, shapes, color, alpha, width, cap }.

const circle = (x, y, r) => ({ circle: true, x, y, r });
const line = (points, closed = false) => ({ points, closed });

function arcPoints(x, y, r, from, to) {
  const steps = Math.max(8, Math.ceil(Math.abs(to - from) * 12));
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  return points;
}

function ellipsePoints(x, y, rx, ry, angle) {
  const points = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    points.push([
      x + px * Math.cos(angle) - py * Math.sin(angle),
      y + px * Math.sin(angle) + py * Math.cos(angle),
    ]);
  }
  return points;
}

function bezierPoints(p0, p1, p2, p3) {
  const points = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const u = 1 - t;
    points.push(
      [0, 1].map(
        (k) =>
          u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k],
      ),
    );
  }
  return points;
}

function membraneRadius(base, a) {
  let shape = 1;
  for (const wave of CELL.membrane)
    shape += wave.amplitude * Math.sin(wave.lobes * a + MOMENT * wave.speed);
  return base * shape;
}

function ring(cx, cy, base, scale, dx = 0, dy = 0) {
  const points = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const r = membraneRadius(base, a) * scale;
    points.push([cx + Math.cos(a) * r + dx, cy + Math.sin(a) * r + dy]);
  }
  return line(points, true);
}

/** Le noyau en médaillon (cell/core.ts) : sombre, cerné d'os, nucléole, double filet gradué. */
function medallion(ops, nx, ny, nr, k) {
  const bone = TOKENS.bone.hex;
  ops.push({
    fill: [circle(nx + nr * SHADOW.x * 2.2, ny + nr * SHADOW.y * 2.2, nr * 1.03)],
    color: TOKENS.shadow.hex,
    alpha: 0.7,
  });
  ops.push({ fill: [circle(nx, ny, nr)], color: TOKENS.plate.hex, alpha: 0.85 });
  ops.push({ stroke: [circle(nx, ny, nr)], width: 2 * k, color: bone, alpha: 1 });
  ops.push({ fill: [circle(nx, ny, nr)], color: TOKENS.plateMadder.hex, alpha: 0.42 });
  const hatches = [];
  for (let l = 0; l < 7; l++) {
    const a = LIGHT + Math.PI - 0.75 + l * 0.25;
    const deep = 0.3 * Math.cos((l - 3) * 0.3);
    hatches.push(
      line([
        [nx + Math.cos(a) * nr * 0.94, ny + Math.sin(a) * nr * 0.94],
        [nx + Math.cos(a) * nr * (0.94 - deep), ny + Math.sin(a) * nr * (0.94 - deep)],
      ]),
    );
  }
  ops.push({ stroke: hatches, width: 0.9 * k, color: bone, alpha: 0.45 });
  ops.push({
    stroke: [line(arcPoints(nx, ny, nr * 0.8, LIGHT - 0.55, LIGHT + 0.55))],
    width: Math.max(1.4 * k, nr * 0.09),
    color: bone,
    alpha: 0.7,
    cap: "round",
  });
  ops.push({ stroke: [circle(nx, ny, nr * 0.9)], width: k, color: bone, alpha: 0.55 });
  const pores = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + MOMENT * 0.05;
    pores.push(
      circle(nx + Math.cos(a) * nr * 0.94, ny + Math.sin(a) * nr * 0.94, Math.max(k, nr * 0.045)),
    );
  }
  ops.push({ fill: pores, color: bone, alpha: 0.85 });
  const chromatin = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.4 + 0.2 * Math.sin(MOMENT * 0.3 + i);
    chromatin.push(
      line(
        bezierPoints(
          [nx + Math.cos(a) * nr * 0.65, ny + Math.sin(a) * nr * 0.65],
          [nx + Math.cos(a + 0.9) * nr * 0.2, ny + Math.sin(a + 0.9) * nr * 0.75],
          [nx + Math.cos(a + 1.4) * nr * 0.7, ny + Math.sin(a + 1.4) * nr * 0.1],
          [nx + Math.cos(a + 2.2) * nr * 0.6, ny + Math.sin(a + 2.2) * nr * 0.6],
        ),
      ),
    );
  }
  ops.push({ stroke: chromatin, width: 1.1 * k, color: bone, alpha: 0.75 });
  ops.push({ fill: [circle(nx + nr * 0.22, ny - nr * 0.18, nr * 0.3)], color: bone, alpha: 0.9 });
  const rings = [circle(nx, ny, nr * CORE.innerRing), circle(nx, ny, nr * CORE.outerRing)];
  ops.push({ stroke: rings, width: CORE.stroke.ring * k, color: bone, alpha: 0.85 });
  const ticks = [];
  for (let i = 0; i < CORE.ticks; i++) {
    const a = (i / CORE.ticks) * Math.PI * 2;
    const from = i % 4 === 0 ? CORE.innerRing : CORE.shortTick;
    ticks.push(
      line([
        [nx + Math.cos(a) * nr * from, ny + Math.sin(a) * nr * from],
        [nx + Math.cos(a) * nr * CORE.outerRing, ny + Math.sin(a) * nr * CORE.outerRing],
      ]),
    );
  }
  ops.push({ stroke: ticks, width: 0.9 * k, color: bone, alpha: 0.6 });
}

/** La cellule entière (cell/draw.ts) : ombre, corps, double feuillet, volume, vésicules, noyau. */
function cell(ops, cx, cy, base) {
  const k = base / LIVE_RADIUS;
  const hue = PIGMENT.hue;
  const glow = tint(hue, CELL.tints.glow);
  const bone = TOKENS.bone.hex;
  const lift = [base * SHADOW.x * 1.6, base * SHADOW.y * 1.6];
  ops.push({ fill: [ring(cx, cy, base, 1.02, ...lift)], color: TOKENS.shadow.hex, alpha: 0.55 });
  ops.push({ fill: [ring(cx, cy, base, 1)], color: TOKENS.plate.hex, alpha: 0.5 });
  ops.push({ fill: [ring(cx, cy, base, 1)], color: tint(hue, CELL.tints.wash), alpha: 0.26 });
  ops.push({ stroke: [ring(cx, cy, base, 1)], width: 2 * k, color: glow, alpha: 0.95 });
  const hatches = [];
  const lit = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const r = membraneRadius(base, a);
    const facing = Math.cos(a - (LIGHT + Math.PI));
    if (facing >= 0.25) {
      const inner = 0.94 - 0.2 * facing * facing;
      hatches.push(
        line([
          [cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94],
          [cx + Math.cos(a) * r * inner, cy + Math.sin(a) * r * inner],
        ]),
      );
    }
    if (Math.cos(a - LIGHT) >= 0.72)
      lit.push([cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9]);
  }
  ops.push({ stroke: hatches, width: 0.9 * k, color: glow, alpha: 0.4 });
  ops.push({ stroke: [line(lit)], width: 3.2 * k, color: bone, alpha: 0.5, cap: "round" });
  ops.push({ stroke: [ring(cx, cy, base, 0.955)], width: k, color: glow, alpha: 0.7 });
  const rungs = [];
  for (let i = 0; i < 96; i += 2) {
    const a = (i / 96) * Math.PI * 2;
    const r = membraneRadius(base, a);
    rungs.push(
      line([
        [cx + Math.cos(a) * r, cy + Math.sin(a) * r],
        [cx + Math.cos(a) * r * 0.955, cy + Math.sin(a) * r * 0.955],
      ]),
    );
  }
  ops.push({ stroke: rungs, width: 0.8 * k, color: glow, alpha: 0.5 });
  // Le cytoplasme : des vésicules, petites bulles vides, hors de la clairière du noyau (ADR 0095).
  // Elles sont rangées par intensité (au vingtième près), une opération par intensité.
  const random = rng(7);
  const byAlpha = new Map();
  for (let i = 0; i < 240; i++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.pow(random(), 0.38) * 0.9;
    const grain = CORE.grain.min + random() * CORE.grain.spread;
    if (distance < CORE.clearing) continue;
    const alpha = Math.round((0.3 + grain * 40) * 20) / 20;
    if (!byAlpha.has(alpha)) byAlpha.set(alpha, []);
    byAlpha
      .get(alpha)
      .push(
        circle(
          cx + Math.cos(angle) * base * distance,
          cy + Math.sin(angle) * base * distance,
          Math.max(0.7, LIVE_RADIUS * grain) * CORE.vesicle * k,
        ),
      );
  }
  for (const [alpha, bubbles] of byAlpha) {
    ops.push({ stroke: bubbles, width: CORE.stroke.vesicle * k, color: bone, alpha });
  }
  // Les grains de pigment, propres à chaque cellule.
  const spots = rng(21);
  const spot = tint(hue, CELL.tints.spot);
  for (let i = 0; i < 4; i++) {
    const angle = spots() * Math.PI * 2;
    const distance = 0.45 + spots() * 0.3;
    const size = 0.035 + spots() * 0.03;
    const shape = line(
      ellipsePoints(
        cx + Math.cos(angle) * base * distance,
        cy + Math.sin(angle) * base * distance,
        base * size,
        base * size * 0.62,
        angle * 3,
      ),
      true,
    );
    ops.push({ fill: [shape], color: spot, alpha: 0.4 });
    ops.push({ stroke: [shape], width: k, color: spot, alpha: 0.8 });
  }
  // La place du noyau est celle de l'instant 0, pas de `MOMENT` : `cell/core.ts` le met alors à
  // `drift` sous le centre.
  medallion(ops, cx, cy + base * CORE.drift, base * CORE.nucleus, k);
}

/** L'icône : l'eau, les rayons, la cellule. `safe` : l'icône que découpe Android (« maskable »). */
function drawing({ safe = false, tab = false } = {}) {
  const base = safe ? 0.3 : 0.355;
  const cx = 0.49;
  const cy = 0.485;
  const lens = base * RAYS.lensPerCell;
  const ops = [{ water: true }];
  const rays = [];
  for (let i = 0; i < RAYS.count; i += tab ? TAB_RAYS.every : 1) {
    const a = (i / RAYS.count) * Math.PI * 2;
    // Un rayon long file jusqu'au bord : jusqu'aux coins, à 0,75 du centre.
    const reach = i % 2 === 0 ? 0.75 / lens : 1.34 + (i % 6) * 0.03;
    rays.push(
      line([
        [cx + Math.cos(a) * lens * RAYS.from, cy + Math.sin(a) * lens * RAYS.from],
        [cx + Math.cos(a) * lens * reach, cy + Math.sin(a) * lens * reach],
      ]),
    );
  }
  ops.push({
    stroke: rays,
    width: tab ? TAB_RAYS.width : lens * RAYS.width,
    color: TOKENS.bone.hex,
    alpha: RAYS.alpha,
  });
  cell(ops, cx, cy, base);
  return ops;
}

// ——— Le PNG : chaque opération marque, dans un masque, les mesures qu'elle couvre. ———

const SAMPLES = 4;

function raster(ops, size) {
  const n = size * SAMPLES;
  const color = new Float64Array(size * size * 3);
  const mask = new Uint16Array(size * size);
  // L'eau : un dégradé rond, calculé au centre de chaque point.
  const inner = rgb(WATER.inner);
  const outer = rgb(WATER.outer);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const t = Math.min(
        1,
        Math.hypot((px + 0.5) / size - WATER.x, (py + 0.5) / size - WATER.y) /
          WATER.far /
          WATER.stop,
      );
      for (let c = 0; c < 3; c++)
        color[(py * size + px) * 3 + c] = inner[c] + (outer[c] - inner[c]) * t;
    }
  }
  const mark = (sx, sy) => {
    mask[(sy >> 2) * size + (sx >> 2)] |= 1 << ((sy & 3) * 4 + (sx & 3));
  };
  for (const op of ops) {
    if (op.water) continue;
    let box = [Infinity, Infinity, -Infinity, -Infinity];
    const grow = (x0, y0, x1, y1) => {
      box = [
        Math.min(box[0], x0),
        Math.min(box[1], y0),
        Math.max(box[2], x1),
        Math.max(box[3], y1),
      ];
    };
    // Coordonnées en mesures : x en part de l'icône, fois n.
    const span = (lo, hi) => [
      Math.max(0, Math.floor(lo * n - 0.5)),
      Math.min(n - 1, Math.ceil(hi * n - 0.5)),
    ];
    const at = (s) => (s + 0.5) / n;
    if (op.fill) {
      for (const shape of op.fill) {
        if (shape.circle) {
          const [y0, y1] = span(shape.y - shape.r, shape.y + shape.r);
          const [x0, x1] = span(shape.x - shape.r, shape.x + shape.r);
          for (let sy = y0; sy <= y1; sy++) {
            for (let sx = x0; sx <= x1; sx++) {
              if ((at(sx) - shape.x) ** 2 + (at(sy) - shape.y) ** 2 <= shape.r ** 2) mark(sx, sy);
            }
          }
          grow(x0, y0, x1, y1);
        } else {
          const ys = shape.points.map((p) => p[1]);
          const [y0, y1] = span(Math.min(...ys), Math.max(...ys));
          const pts = shape.points;
          for (let sy = y0; sy <= y1; sy++) {
            const y = at(sy);
            const cuts = [];
            for (let i = 0; i < pts.length; i++) {
              const [ax, ay] = pts[i];
              const [bx, by] = pts[(i + 1) % pts.length];
              if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
            }
            cuts.sort((a, b) => a - b);
            for (let i = 0; i + 1 < cuts.length; i += 2) {
              const [x0, x1] = [Math.ceil(cuts[i] * n - 0.5), Math.floor(cuts[i + 1] * n - 0.5)];
              for (let sx = Math.max(0, x0); sx <= Math.min(n - 1, x1); sx++) mark(sx, sy);
              grow(x0, sy, x1, sy);
            }
          }
        }
      }
    } else {
      const half = op.width / 2;
      const round = op.cap === "round";
      for (const shape of op.stroke) {
        if (shape.circle) {
          const reach = shape.r + half;
          const [y0, y1] = span(shape.y - reach, shape.y + reach);
          const [x0, x1] = span(shape.x - reach, shape.x + reach);
          for (let sy = y0; sy <= y1; sy++) {
            for (let sx = x0; sx <= x1; sx++) {
              if (Math.abs(Math.hypot(at(sx) - shape.x, at(sy) - shape.y) - shape.r) <= half)
                mark(sx, sy);
            }
          }
          grow(x0, y0, x1, y1);
          continue;
        }
        const pts = shape.points;
        const last = shape.closed ? pts.length : pts.length - 1;
        for (let i = 0; i < last; i++) {
          const [ax, ay] = pts[i];
          const [bx, by] = pts[(i + 1) % pts.length];
          // Les jointures sont rondes ; les bouts, ronds ou droits selon `cap`.
          const roundStart = shape.closed || i > 0 || round;
          const roundEnd = shape.closed || i < last - 1 || round;
          const [y0, y1] = span(Math.min(ay, by) - half, Math.max(ay, by) + half);
          const [x0, x1] = span(Math.min(ax, bx) - half, Math.max(ax, bx) + half);
          const dx = bx - ax;
          const dy = by - ay;
          const length = Math.hypot(dx, dy) || 1e-9;
          for (let sy = y0; sy <= y1; sy++) {
            for (let sx = x0; sx <= x1; sx++) {
              const px = at(sx) - ax;
              const py = at(sy) - ay;
              const along = (px * dx + py * dy) / length;
              let inside;
              if (along < 0) inside = roundStart && Math.hypot(px, py) <= half;
              else if (along > length) inside = roundEnd && Math.hypot(px - dx, py - dy) <= half;
              else inside = Math.abs(px * dy - py * dx) / length <= half;
              if (inside) mark(sx, sy);
            }
          }
          grow(x0, y0, x1, y1);
        }
      }
    }
    if (box[0] > box[2]) continue;
    const paint = rgb(op.color);
    const [bx0, by0, bx1, by1] = [
      box[0] >> 2,
      box[1] >> 2,
      Math.min(size - 1, box[2] >> 2),
      Math.min(size - 1, box[3] >> 2),
    ];
    for (let py = Math.max(0, by0); py <= by1; py++) {
      for (let px = Math.max(0, bx0); px <= bx1; px++) {
        const index = py * size + px;
        let bits = mask[index];
        if (bits === 0) continue;
        mask[index] = 0;
        let count = 0;
        while (bits) {
          bits &= bits - 1;
          count++;
        }
        const cover = (op.alpha * count) / (SAMPLES * SAMPLES);
        for (let c = 0; c < 3; c++) {
          color[index * 3 + c] += (paint[c] - color[index * 3 + c]) * cover;
        }
      }
    }
  }
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0;
    for (let i = 0; i < size * 3; i++)
      raw[py * (size * 3 + 1) + 1 + i] = Math.round(color[py * size * 3 + i]);
  }
  return raw;
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}

/** Un PNG en rouge, vert, bleu, à partir des lignes de points (chacune précédée de son filtre). */
function png(size, raw) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 8 bits par couleur
  header[9] = 2; // rouge, vert, bleu
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ——— Le SVG : la même liste de formes, sur une grille de 100. ———

function svg(ops) {
  const at = (v) => String(Math.round(v * 1000) / 10);
  const d = (shape) => {
    if (shape.circle) {
      const r = at(shape.r);
      return `M${at(shape.x - shape.r)} ${at(shape.y)}a${r} ${r} 0 1 0 ${at(2 * shape.r)} 0a${r} ${r} 0 1 0 -${at(2 * shape.r)} 0`;
    }
    return (
      shape.points.map((p, i) => `${i === 0 ? "M" : "L"}${at(p[0])} ${at(p[1])}`).join("") +
      (shape.closed ? "Z" : "")
    );
  };
  const body = ops.map((op) => {
    if (op.water) return `<rect width="100" height="100" fill="url(#water)"/>`;
    const shapes = op.fill ?? op.stroke;
    const paths = shapes.map(d).join("");
    const opacity =
      op.alpha === 1
        ? ""
        : op.fill
          ? ` fill-opacity="${op.alpha}"`
          : ` stroke-opacity="${op.alpha}"`;
    if (op.fill) return `<path d="${paths}" fill="${op.color}"${opacity}/>`;
    const cap = op.cap === "round" ? ` stroke-linecap="round"` : "";
    return `<path d="${paths}" fill="none" stroke="${op.color}" stroke-width="${at(op.width)}"${opacity}${cap} stroke-linejoin="round"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><radialGradient id="water" cx="${at(WATER.x)}" cy="${at(WATER.y)}" r="${at(WATER.far * WATER.stop)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${WATER.inner}"/><stop offset="1" stop-color="${WATER.outer}"/></radialGradient></defs>
${body.join("\n")}
</svg>
`;
}

/** Les fichiers : nom, taille, et l'icône que découpe Android (« maskable »). */
const FILES = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["icon-maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, false],
];

/** Les points de chaque PNG (lignes filtrées, avant compression) et le texte du SVG. */
function icons() {
  const result = {};
  for (const [name, size, safe] of FILES)
    result[name] = { size, raw: raster(drawing({ safe }), size) };
  result["icon.svg"] = { text: svg(drawing({ tab: true })) };
  return result;
}

module.exports = { TOKENS, WATER, PIGMENT, CELL, tint, FILES, icons };

if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, icon] of Object.entries(icons())) {
    fs.writeFileSync(path.join(OUT, name), icon.text ?? png(icon.size, icon.raw));
    process.stdout.write(`${name}\n`);
  }
}
