import { describe, expect, it } from "vitest";
import { canvasPen } from "./pen";

function spy() {
  const calls: string[] = [];
  const ctx = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (kept, name: string): unknown =>
        name in kept
          ? kept[name]
          : (...given: readonly number[]) => {
              calls.push(`${name} ${given.join(" ")}`.trim());
            },
    },
  );
  return { calls, ctx, pen: canvasPen(ctx as unknown as CanvasRenderingContext2D) };
}

describe("le crayon qui rend la cellule sur une toile simple", () => {
  it("remplit puis cerne la même forme, et n'y revient pas avec la suivante", () => {
    const { calls, ctx, pen } = spy();
    pen.circle(5, 5, 2).fill({ color: 0x00ff00, alpha: 0.5 });
    pen.stroke({ width: 2, color: 0x0000ff, alpha: 1.4 });
    expect(calls.filter((call) => call === "beginPath")).toHaveLength(1);
    expect(calls.slice(-2)).toEqual(["fill", "stroke"]);
    expect(ctx).toMatchObject({ fillStyle: "#00ff00", strokeStyle: "#0000ff", globalAlpha: 1 });
    pen.moveTo(0, 0).lineTo(1, 1);
    expect(calls.slice(-3)).toEqual(["beginPath", "moveTo 0 0", "lineTo 1 1"]);
  });

  it("garde tous les traits d'une même encre dans un seul tracé, et ferme ses contours", () => {
    const { calls, pen } = spy();
    pen.moveTo(0, 0).quadraticCurveTo(1, 1, 2, 2).moveTo(3, 3).bezierCurveTo(1, 2, 3, 4, 5, 6);
    pen.ellipse(9, 9, 2, 1).poly([0, 0, 4, 0, 4, 4]);
    pen.stroke({ width: 1, color: 1, alpha: 1 });
    expect(calls.filter((call) => call === "beginPath")).toHaveLength(1);
    expect(calls.slice(-5)).toEqual([
      "moveTo 0 0",
      "lineTo 4 0",
      "lineTo 4 4",
      "closePath",
      "stroke",
    ]);
  });
});
