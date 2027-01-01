interface Ink {
  readonly color: number;
  readonly alpha: number;
}

interface Line extends Ink {
  readonly width: number;
  readonly cap?: "round";
  readonly join?: "round";
}

export interface Pen {
  clear: () => Pen;
  circle: (x: number, y: number, r: number) => Pen;
  ellipse: (x: number, y: number, rx: number, ry: number) => Pen;
  poly: (points: number[], close?: boolean) => Pen;
  moveTo: (x: number, y: number) => Pen;
  lineTo: (x: number, y: number) => Pen;
  quadraticCurveTo: (bx: number, by: number, x: number, y: number) => Pen;
  bezierCurveTo: (ax: number, ay: number, bx: number, by: number, x: number, y: number) => Pen;
  fill: (ink: Ink) => Pen;
  stroke: (line: Line) => Pen;
}

const TURN = Math.PI * 2;
const css = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

export function canvasPen(ctx: CanvasRenderingContext2D): Pen {
  let inked = true;
  const draw = (trace: () => void): Pen => {
    if (inked) ctx.beginPath();
    inked = false;
    trace();
    return pen;
  };
  const ink = (alpha: number, lay: () => void): Pen => {
    ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
    lay();
    inked = true;
    return pen;
  };
  const oval = (x: number, y: number, rx: number, ry: number): Pen =>
    draw(() => {
      ctx.moveTo(x + rx, y);
      ctx.ellipse(x, y, rx, ry, 0, 0, TURN);
    });
  const pen: Pen = {
    clear: () => pen,
    circle: (x, y, r) => oval(x, y, r, r),
    ellipse: oval,
    poly: (points) =>
      draw(() => {
        ctx.moveTo(points[0] ?? 0, points[1] ?? 0);
        for (let at = 2; at < points.length; at += 2) {
          ctx.lineTo(points[at] ?? 0, points[at + 1] ?? 0);
        }
        ctx.closePath();
      }),
    moveTo: (x, y) =>
      draw(() => {
        ctx.moveTo(x, y);
      }),
    lineTo: (x, y) =>
      draw(() => {
        ctx.lineTo(x, y);
      }),
    quadraticCurveTo: (...curve) =>
      draw(() => {
        ctx.quadraticCurveTo(...curve);
      }),
    bezierCurveTo: (...curve) =>
      draw(() => {
        ctx.bezierCurveTo(...curve);
      }),
    fill: ({ color, alpha }) =>
      ink(alpha, () => {
        ctx.fillStyle = css(color);
        ctx.fill();
      }),
    stroke: ({ color, alpha, width, cap, join }) =>
      ink(alpha, () => {
        ctx.strokeStyle = css(color);
        ctx.lineWidth = width;
        ctx.lineCap = cap ?? "butt";
        ctx.lineJoin = join ?? "miter";
        ctx.stroke();
      }),
  };
  return pen;
}
