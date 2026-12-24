export interface Draw {
  readonly board: string;
  readonly what: string;
  readonly args: readonly unknown[];
  readonly transform: readonly number[];
  readonly mode: string;
  readonly fill: string;
}

export interface FakeBoard {
  readonly canvas: HTMLCanvasElement;
  readonly name: string;
}

const PEN_START = { globalCompositeOperation: "source-over", globalAlpha: 1 };
const NEUTRAL = [1, 0, 0, 1, 0, 0] as const;

export function fakeBoards() {
  const draws: Draw[] = [];
  let made = 0;
  const board = (named?: string): FakeBoard => {
    made += 1;
    const name = named ?? `board-${String(made)}`;
    let transform: readonly number[] = NEUTRAL;
    const pen: Record<string, unknown> = { ...PEN_START };
    const canvas = { width: 0, height: 0, name };
    const known: Readonly<Record<string, unknown>> = {
      canvas,
      setTransform: (...to: number[]) => (transform = to),
    };
    const ctx = new Proxy(pen, {
      get: (_, key) =>
        known[String(key)] ??
        pen[String(key)] ??
        ((...args: unknown[]) => {
          const mode = String(pen["globalCompositeOperation"]);
          const fill = String(pen["fillStyle"]);
          draws.push({ board: name, what: String(key), args, transform, mode, fill });
        }),
    });
    return {
      name,
      canvas: Object.assign(canvas, { getContext: () => ctx }) as unknown as HTMLCanvasElement,
    };
  };
  const stubs = {
    document: { createElement: () => board().canvas },
    Path2D: function (this: object, d: string) {
      Object.assign(this, { d });
    },
    devicePixelRatio: 2,
  };
  return { draws, board, stubs };
}
