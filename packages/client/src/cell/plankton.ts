export const PLANKTON = [
  "drop",
  "essence",
  "bubble",
  "egg",
  "larva",
  "disc",
  "leaf",
  "star",
  "radiolarian",
  "fan",
  "medusa",
] as const;
export type Plankton = (typeof PLANKTON)[number];

export interface PlanktonInk {
  readonly bone: string;
  readonly ink: string;
  readonly tint: string;
}

type Draw = (ctx: CanvasRenderingContext2D, ink: PlanktonInk) => void;

const TURN = Math.PI * 2;
const CONTOUR = 3;
const HATCH = 1.6;

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r, 0, 0, TURN);
}

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function around(
  ctx: CanvasRenderingContext2D,
  count: number,
  each: (index: number) => void,
  from = 0,
): void {
  for (let index = 0; index < count; index++) {
    ctx.save();
    ctx.rotate(from + (index / count) * TURN);
    each(index);
    ctx.restore();
  }
}

function paper(ctx: CanvasRenderingContext2D, ink: PlanktonInk, wash: number): void {
  ctx.fillStyle = ink.bone;
  ctx.fill();
  ctx.fillStyle = ink.tint;
  ctx.globalAlpha = wash;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ink.ink;
  ctx.lineWidth = CONTOUR;
  ctx.stroke();
}

function spindle(ctx: CanvasRenderingContext2D, half: number, width: number): void {
  ctx.beginPath();
  ctx.moveTo(0, -half);
  ctx.bezierCurveTo(width, -half * 0.45, width, half * 0.45, 0, half);
  ctx.bezierCurveTo(-width, half * 0.45, -width, -half * 0.45, 0, -half);
}

const drop: Draw = (ctx, ink) => {
  circle(ctx, 0, 0, 49);
  ctx.fillStyle = ink.bone;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = ink.tint;
  ctx.globalAlpha = 0.42;
  circle(ctx, 2.5, 3, 47);
  ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 49.5, 49.5, 0, 0, TURN);
  ctx.ellipse(-5, -6, 48, 48, 0, 0, TURN, true);
  ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = ink.ink;
  ctx.lineWidth = 0.35;
  for (let turn = -0.5; turn < 2.1; turn += 0.045) {
    const deep = 5 + 8 * Math.sin(((turn + 0.5) / 2.6) * Math.PI);
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    line(ctx, x * 49, y * 49, x * (49 - deep) - 1.5, y * (49 - deep) - 1.5);
  }
  ctx.restore();
  ctx.strokeStyle = ink.bone;
  ctx.lineCap = "round";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 44, 0, Math.PI * 1.08, Math.PI * 1.36);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 44, 0, Math.PI * 1.41, Math.PI * 1.46);
  ctx.stroke();
  ctx.strokeStyle = ink.tint;
  ctx.lineWidth = 1;
  circle(ctx, 0, 0, 49);
  ctx.stroke();
};

const essence: Draw = (ctx, ink) => {
  ctx.beginPath();
  ctx.moveTo(-8, -45);
  ctx.bezierCurveTo(16, -52, 40, -34, 45, -10);
  ctx.bezierCurveTo(50, 18, 32, 34, 14, 43);
  ctx.bezierCurveTo(-8, 52, -40, 40, -45, 12);
  ctx.bezierCurveTo(-50, -14, -30, -40, -8, -45);
  paper(ctx, ink, 0.22);
  ctx.lineWidth = HATCH;
  for (const [x, y, r] of [
    [20, 24, 7],
    [2, 34, 4.5],
    [33, 4, 4.5],
    [22, -26, 5],
    [-34, 2, 4],
    [4, -36, 3.5],
  ] as const) {
    circle(ctx, x, y, r);
    ctx.stroke();
  }
  ctx.save();
  circle(ctx, -9, -3, 21);
  paper(ctx, ink, 0.95);
  ctx.clip();
  ctx.lineWidth = 2;
  for (let x = -40; x < 30; x += 6) line(ctx, x, -26, x + 22, 22);
  ctx.restore();
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-20, 28);
  ctx.quadraticCurveTo(-34, 24, -37, 12);
  ctx.stroke();
};

const bubble: Draw = (ctx, ink) => {
  circle(ctx, 0, 0, 42);
  ctx.strokeStyle = ink.bone;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 27, 27, 0, Math.PI * 1.05, Math.PI * 1.45);
  ctx.lineWidth = 7;
  ctx.stroke();
};

const egg: Draw = (ctx, ink) => {
  circle(ctx, 0, 0, 45);
  paper(ctx, ink, 0.12);
  ctx.lineWidth = 2.4;
  for (let cell = 0; cell < 6; cell++) {
    const angle = (cell * TURN) / 6 + 0.3;
    circle(ctx, Math.cos(angle) * 24, Math.sin(angle) * 24, 13);
    ctx.fillStyle = ink.tint;
    ctx.fill();
    ctx.stroke();
  }
  circle(ctx, 0, 0, 14);
  ctx.fill();
  ctx.stroke();
};

const larva: Draw = (ctx, ink) => {
  ctx.strokeStyle = ink.bone;
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    line(ctx, side * 12, -18, side * 46, -40);
    line(ctx, side * 14, -6, side * 48, -4);
    line(ctx, side * 10, 6, side * 38, 28);
  }
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.bezierCurveTo(28, -34, 24, 14, 0, 46);
  ctx.bezierCurveTo(-24, 14, -28, -34, 0, -36);
  paper(ctx, ink, 0.7);
  circle(ctx, 0, -20, 6);
  ctx.fillStyle = ink.ink;
  ctx.fill();
};

const disc: Draw = (ctx, ink) => {
  circle(ctx, 0, 0, 46);
  paper(ctx, ink, 0.25);
  around(ctx, 6, (index) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, 38, 38, 0, 0, TURN / 6);
    ctx.closePath();
    ctx.fillStyle = ink.tint;
    ctx.globalAlpha = index % 2 === 0 ? 0.95 : 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
  });
  ctx.lineWidth = HATCH;
  around(ctx, 24, () => {
    line(ctx, 14, 0, 38, 0);
  });
  ctx.lineWidth = 3;
  circle(ctx, 0, 0, 38);
  ctx.stroke();
  circle(ctx, 0, 0, 11);
  paper(ctx, ink, 0.1);
};

const leaf: Draw = (ctx, ink) => {
  spindle(ctx, 49, 26);
  paper(ctx, ink, 0.62);
  ctx.lineWidth = HATCH;
  for (let y = -34; y <= 34; y += 7) {
    const reach = 15 * (1 - (y / 44) ** 2);
    line(ctx, 3, y, 3 + reach, y - 3);
    line(ctx, -3, y, -3 - reach, y - 3);
  }
  ctx.lineWidth = 3;
  line(ctx, 0, -44, 0, 44);
  circle(ctx, 0, 0, 5);
  paper(ctx, ink, 0);
};

const star: Draw = (ctx, ink) => {
  around(ctx, 10, (index) => {
    ctx.translate(0, index % 2 === 0 ? -29 : -22);
    spindle(ctx, index % 2 === 0 ? 20 : 14, 8);
    paper(ctx, ink, index % 2 === 0 ? 0.85 : 0.3);
  });
  circle(ctx, 0, 0, 11);
  paper(ctx, ink, 0.6);
  circle(ctx, 0, 0, 4);
  ctx.fillStyle = ink.ink;
  ctx.fill();
};

const radiolarian: Draw = (ctx, ink) => {
  ctx.strokeStyle = ink.bone;
  ctx.lineCap = "round";
  around(ctx, 12, (index) => {
    ctx.lineWidth = index % 2 === 0 ? 6 : 3;
    line(ctx, 26, 0, index % 2 === 0 ? 49 : 40, 0);
  });
  circle(ctx, 0, 0, 29);
  paper(ctx, ink, 0.75);
  ctx.fillStyle = ink.ink;
  circle(ctx, 0, 0, 5);
  ctx.fill();
  around(ctx, 6, () => {
    circle(ctx, 12, 0, 4.4);
    ctx.fill();
  });
  around(
    ctx,
    12,
    () => {
      circle(ctx, 22, 0, 3.2);
      ctx.fill();
    },
    TURN / 24,
  );
};

const fan: Draw = (ctx, ink) => {
  ctx.strokeStyle = ink.bone;
  ctx.lineWidth = 5;
  line(ctx, 0, 48, 0, 18);
  for (const index of [-3, 3, -2, 2, -1, 1, 0]) {
    ctx.save();
    ctx.translate(0, 24);
    ctx.rotate(index * 0.36);
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(-10, -58);
    ctx.quadraticCurveTo(0, -72, 10, -58);
    ctx.lineTo(3, 0);
    ctx.closePath();
    paper(ctx, ink, index % 2 === 0 ? 0.85 : 0.35);
    ctx.lineWidth = HATCH;
    line(ctx, 0, -8, 0, -58);
    ctx.restore();
  }
};

const medusa: Draw = (ctx, ink) => {
  ctx.lineCap = "round";
  ctx.strokeStyle = ink.bone;
  ctx.lineWidth = 2.5;
  for (const x of [-26, -17, -8, 0, 8, 17, 26]) {
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.bezierCurveTo(x * 1.5, 8, x * 0.5, 22, x * 1.1, 49 - Math.abs(x) * 0.4);
    ctx.stroke();
  }
  ctx.strokeStyle = ink.tint;
  ctx.lineWidth = 6;
  for (const x of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(x, -8);
    ctx.bezierCurveTo(x + 7, 2, x - 7, 12, x, 24);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-34, -10);
  ctx.bezierCurveTo(-34, -60, 34, -60, 34, -10);
  for (let x = 34; x > -34; x -= 17) ctx.quadraticCurveTo(x - 8.5, 0, x - 17, -10);
  paper(ctx, ink, 0.6);
  ctx.lineWidth = HATCH;
  for (const x of [-20, -10, 0, 10, 20]) {
    ctx.beginPath();
    ctx.moveTo(x * 0.3, -44);
    ctx.quadraticCurveTo(x, -34, x * 1.15, -12);
    ctx.stroke();
  }
};

const DRAWS: Readonly<Record<Plankton, Draw>> = {
  drop,
  essence,
  bubble,
  egg,
  larva,
  disc,
  leaf,
  star,
  radiolarian,
  fan,
  medusa,
};

export function drawPlankton(
  ctx: CanvasRenderingContext2D,
  figure: Plankton,
  ink: PlanktonInk,
  size: number,
): void {
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 100, size / 100);
  ctx.lineJoin = "round";
  DRAWS[figure](ctx, ink);
  ctx.restore();
}
