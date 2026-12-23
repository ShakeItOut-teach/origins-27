import type { HeroRarity } from "@o27/data";
import { useEffect, useRef } from "react";
import { drawPlankton } from "../cell/plankton";
import type { Plankton } from "../cell/plankton";
import { partyInks } from "../game/partyInks";

export function PlanktonMark({
  figure,
  rarity,
  side = 96,
}: {
  readonly figure: Plankton;
  readonly rarity: HeroRarity;
  readonly side?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx === null || ctx === undefined) return;
    const { bone, ink, tones } = partyInks(rarity);
    ctx.clearRect(0, 0, side, side);
    drawPlankton(ctx, figure, { bone, ink, tint: tones[0] ?? bone }, side);
  }, [figure, rarity, side]);
  return <canvas ref={canvas} width={side} height={side} aria-hidden />;
}
