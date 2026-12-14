/**
 * Les silhouettes gravées des cellules filles : celles des 27 chemins (ADR 0107, choix 8A et 13A).
 * Grille de 48, tête vers la droite (le sens du trajet) ; la gravure est ajoutée par `game/engrave`.
 */
import type { TroopId } from "@o27/data";
import type { Layer } from "./engrave";
import { body, circle, ellipse, leaf, spokes, stroke } from "./engrave";
import type { TroopDrawing } from "./troopKit";
import { S, P, f, fringe, flip } from "./troopKit";

/** La chaîne de cellules du Filament : un tube qui serpente, ses cloisons, ses grains. */
function filament(): Layer[] {
  // Le milieu du tube au point `i` (de 0 à 40) : il serpente en descendant un peu.
  const spine = (i: number): [number, number] => {
    const x = 3 + (42 * Math.min(40, Math.max(0, i))) / 40;
    return [x, 26 - 4.6 * Math.sin(((x - 3) / 42) * Math.PI * 1.6) - (x - 3) * 0.1];
  };
  const w = 2.9;
  const norm = (i: number): [number, number] => {
    const [ax, ay] = spine(i - 1);
    const [bx, by] = spine(i + 1);
    const l = Math.hypot(bx - ax, by - ay);
    return [-(by - ay) / l, (bx - ax) / l];
  };
  const steps = Array.from({ length: 41 }, (_, i) => i);
  const side = (sign: number) =>
    steps.map((i) => {
      const [x, y] = spine(i);
      const [nx, ny] = norm(i);
      return `${f(x + sign * nx * w)} ${f(y + sign * ny * w)}`;
    });
  const top = side(-1);
  const bottom = side(1);
  const d = `M${top.join("L")}A${String(w)} ${String(w)} 0 0 1 ${bottom.at(-1) ?? ""}L${bottom.reverse().join("L")}A${String(w)} ${String(w)} 0 0 1 ${top[0] ?? ""}z`;
  const walls: string[] = [];
  const grains: string[] = [];
  for (let i = 3; i < 40; i += 3) {
    const [x, y] = spine(i);
    const [nx, ny] = norm(i);
    walls.push(`M${f(x - nx * w)} ${f(y - ny * w)}L${f(x + nx * w)} ${f(y + ny * w)}`);
    const [gx, gy] = spine(i + 1);
    if (i % 6 === 0) grains.push(circle(gx + 0.4, gy, 0.9));
  }
  return [
    body(d, { box: [2, 13, 47, 34], wash: "madder", hatch: { from: 50, cross: 70 }, line: 2 }),
    stroke(walls.join(""), 0.9),
    stroke(grains.join(""), 0.8),
  ];
}

/** Les perles d'une couronne : les cellules de la sphère. */
function ring(cx: number, cy: number, r: number, count: number, turn = 0): string {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = ((i / count) * 360 + turn) * (Math.PI / 180);
    out.push(`M${f(cx + r * Math.cos(t))} ${f(cy + r * Math.sin(t))}h.01`);
  }
  return out.join("");
}

/** La boule du coccolithophore : la cellule, puis ses boutons de craie posés en couronne. */
function coccoliths(): Layer[] {
  const out: Layer[] = [
    body(circle(24, 24, 12.4), {
      box: [11.6, 11.6, 36.4, 36.4],
      wash: "prussian",
      hatch: { from: 50 },
      stipple: 1,
    }),
  ];
  const plate = (cx: number, cy: number, turn: number, k: number) => {
    out.push(
      body(leaf(cx, cy, 4.6, 2.7, turn), { wash: "prussian", hatch: { from: 40 + k }, line: 1.4 }),
    );
    out.push(stroke(leaf(cx, cy, 2.3, 0.9, turn), 0.8));
  };
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * 360 - 100;
    const t = (a * Math.PI) / 180;
    plate(
      24 + 14.4 * Math.cos(t),
      24 + 14.4 * Math.sin(t),
      a + 90,
      Math.round(24 + 14.4 * Math.sin(t)),
    );
  }
  plate(20, 21, 30, 4);
  plate(28.6, 23.4, -20, 10);
  plate(22.6, 29.4, 70, 14);
  return out;
}

export const TROOPS_OF_PATHS = {
  // ——— Les 27 chemins ———
  // Verrière (diatomée) : une navette de verre, sa fente au milieu, ses stries.
  diatom: {
    role: "defend",
    rank: 2,
    loco: "rampe",
    pieces: [
      S(
        body("M4 24C10 17 18 15 24 15s14 2 20 9c-6 7-14 9-20 9S10 31 4 24z", {
          box: [4, 15, 44, 33],
          wash: "prussian",
          hatch: { from: 56 },
        }),
        stroke(
          [9, 12, 15, 18, 21, 27, 30, 33, 36, 39]
            .map((x) => {
              const h = 8.6 * Math.sqrt(Math.max(0, 1 - ((x - 24) / 20) ** 2));
              return `M${f(x)} ${f(24 - h + 0.8)}V22.6M${f(x)} 25.4V${f(24 + h - 0.8)}`;
            })
            .join(""),
          0.75,
        ),
        stroke("M7.6 24h14M26.4 24h14", 1.2),
        body(circle(24, 24, 1.8), { line: 1.2 }),
      ),
    ],
  },
  // Filament (Beggiatoa) : une longue chaîne de cellules, ses grains de soufre.
  beggiatoa: {
    role: "frappe",
    rank: 2,
    loco: "rampe",
    pieces: [S(...filament())],
  },
  // Cilié des vases (Metopus) : une cellule tordue, couverte de cils, sa spirale de cils plus longs.
  metopus: {
    role: "file",
    rank: 2,
    loco: "cils",
    pieces: [
      P("beat", [24, 25], stroke(fringe([23, 25.6, 16.6, 11.2], [100, 330], 14, 2.6), 1)),
      S(
        body(
          "M8 30c-2-6 1-12 7-14 4-1.4 7 0 10-2 4-2.6 9-3 13-1 3 1.4 4 4 2 6-2 2-5 2-7 3-3 1.4-3 5 0 7 3 2 5 4 3 7-2 3-8 4-14 3-7-1-12-3-14-9z",
          {
            box: [7, 12.6, 42, 37.6],
            wash: "verdigris",
            hatch: { from: 54, cross: 70 },
            stipple: 1.1,
          },
        ),
        stroke("M27.6 19.6c3 .4 5 1.4 6.4 3.2", 1, { dash: "1 1.2" }),
        body(ellipse(18.6, 26.4, 5.4, 3.2), { wash: "verdigris", line: 1.4 }),
      ),
      P(
        "beat",
        [36, 19],
        stroke("M30 19.6l1.4-3.4M33.4 19.6l2.2-2.8M36.6 20.6l3.2-1.8M39.4 22.6l3.4-.6", 1.4),
      ),
    ],
  },
  // Larve nageuse (nauplius) : vue de dessus, une larve en poire, son œil unique, trois paires de pattes.
  nauplius: {
    role: "file",
    rank: 3,
    loco: "bonds",
    pieces: [
      P(
        "kick",
        [28, 15],
        stroke(
          "M34 14.6c1-4 0-7-2-9.4M28 13.6c0-4-2-7-5-8.8M22.4 15.4c-1-3-4-5.4-7-6M32 5.2l-2.2 1M23 4.8l-1.6 1.8M15.4 9.4l-.2 2.2",
          1.4,
        ),
      ),
      P(
        "kick",
        [28, 33],
        stroke(
          flip(
            "M34 14.6C35 10.6 34 7.6 32 5.2M28 13.6C28 9.6 26 6.6 23 4.8M22.4 15.4C21.4 12.4 18.4 10 15.4 9.4M32 5.2L29.8 6.2M23 4.8L21.4 6.6M15.4 9.4L15.2 11.6",
          ),
          1.4,
        ),
      ),
      S(
        body("M40 24c0-7-5-11-12-11-7 0-14 5-20 11 6 6 13 11 20 11 7 0 12-4 12-11z", {
          box: [8, 13, 40, 35],
          wash: "verdigris",
          hatch: { from: 54 },
          stipple: 1,
        }),
        stroke("M20 18c-2 2-3.6 4-4.6 6 1 2 2.6 4 4.6 6", 0.9),
        body(circle(34.6, 24, 1.9), { wash: "madder", line: 1.1 }),
      ),
    ],
  },
  // Guetteuse (Érythropsidinium) : une cellule et son grand œil à cristallin, son piston.
  erythropsidinium: {
    role: "defend",
    rank: 3,
    loco: "bonds",
    pieces: [
      P(
        "kick",
        [16, 29],
        body("M16.4 28.6c-2 3.4-4.4 7.4-7.6 11l1.6 1.2c3.4-3.2 6.4-7.2 8.4-10.8z", { line: 1.3 }),
        body(circle(9, 41.2, 1.8), { line: 1.2 }),
      ),
      S(
        body(ellipse(22, 22, 11.6, 9.4), {
          box: [10.4, 12.6, 33.6, 31.4],
          wash: "prussian",
          hatch: { from: 50, cross: 62 },
          stipple: 0.8,
        }),
        stroke("M20 12.8c-1.8 6-1.8 12.6 0 18.4M23.6 12.7c-1.8 6-1.8 12.8 0 18.6", 1.1),
        body(circle(34, 20, 6.4), { wash: "madder", hatch: { from: 50, cross: 56 }, line: 2 }),
        body(circle(37.6, 18.6, 3.2), { line: 1.5 }),
      ),
    ],
  },
  // Pêcheuse (foraminifère) : une coquille en loges, son filet de fils collants, une prise.
  foraminifer: {
    role: "frappe",
    rank: 3,
    loco: "rampe",
    pieces: [
      P(
        "ripple",
        [24, 23],
        stroke(spokes([24, 23], 11, 22, 30, 15), 0.7, { dash: "1.4 1.2" }),
        stroke(
          "M39.4 13.6c2 3 3 6 3.4 9.4M8.6 32.4c-2-3-3-6-3.4-9.4M33 37.6c-3 1.6-6 2.2-9 2.2",
          0.6,
        ),
        body(circle(42.6, 19.4, 1.9), { wash: "verdigris", line: 1.1 }),
      ),
      S(
        body(circle(17.4, 18.6, 3.8), { wash: "madder", hatch: { from: 32 }, line: 1.7 }),
        body(circle(24.4, 15.8, 4.8), { wash: "madder", hatch: { from: 38 }, line: 1.9 }),
        body(circle(31.4, 21.6, 6.2), {
          box: [25, 15, 38, 28],
          wash: "madder",
          hatch: { from: 50 },
          stipple: 1.4,
        }),
        body(circle(21.6, 27.4, 7.4), {
          box: [14, 20, 29, 35],
          wash: "madder",
          hatch: { from: 50, cross: 62 },
          stipple: 1.4,
        }),
      ),
    ],
  },
  // Cuirassée de craie (coccolithophore) : une boule couverte de boutons de craie.
  coccolithophore: {
    role: "defend",
    rank: 4,
    loco: "derive",
    pieces: [S(...coccoliths())],
  },
  // Sphère (volvox) : une colonie ronde de cellules sœurs, trois filles dedans ; elle roule.
  volvox: {
    role: "egal",
    rank: 4,
    loco: "derive",
    pieces: [
      S(
        body(circle(24, 24, 19), {
          box: [5, 5, 43, 43],
          wash: "soft",
          hatch: { from: 62, cross: 76 },
        }),
      ),
      P(
        "spin",
        [24, 24],
        stroke(ring(24, 24, 16.6, 26) + ring(24, 24, 12.6, 18, 7), 1.7),
        body(circle(18.6, 19.6, 4.6), { wash: "soft", hatch: { from: 38 }, line: 1.5 }),
        body(circle(29.4, 21, 3.8), { wash: "soft", hatch: { from: 50 }, line: 1.4 }),
        body(circle(22.6, 30, 4), { wash: "soft", hatch: { from: 52 }, line: 1.4 }),
      ),
    ],
  },
  // Peigne (cténophore) : un ovale de gelée, ses rangées de peignes, deux tentacules qui traînent.
  ctenophore: {
    role: "frappe",
    rank: 4,
    loco: "cils",
    pieces: [
      S(
        stroke("M20 29.4c-4 4-10 6-17 7M24 31c-3 5-8 9-14 12", 1.2),
        stroke(
          "M14.6 32.8l.8 2.6M10.4 34.4l.8 2.6M6.4 35.4l.8 2.6M19 36.4l1.8 2M15.4 40l1.8 1.8M12 42.2l1.6 1.6",
          0.8,
        ),
        body(ellipse(28, 22, 12.4, 10), {
          box: [15.6, 12, 40.4, 32],
          wash: "madder",
          hatch: { from: 54 },
          stipple: 0.6,
        }),
        stroke("M17.6 17.6c6-6 16-6 22 0M16 22c7-2.6 17-2.6 24.4 0M17.6 26.4c6 6 16 6 22 0", 0.9),
        body(circle(16.4, 22, 1.4), { line: 1 }),
        stroke("M39 20.4v3.2", 1.4),
      ),
      P(
        "ripple",
        [28, 22],
        stroke(
          [-1, 0, 1]
            .map((row) =>
              [21, 25, 29, 33, 37]
                .map(
                  (x) =>
                    `M${f(x)} ${f(22 + row * (row === 0 ? 0 : 1) * (5.6 - Math.abs(x - 28.6) * 0.32))}h1.8`,
                )
                .join(""),
            )
            .join(""),
          1.8,
        ),
      ),
    ],
  },
} satisfies Partial<Record<TroopId, TroopDrawing>>;
