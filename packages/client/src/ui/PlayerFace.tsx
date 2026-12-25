import type { FigureId } from "@o27/data";
import { useState } from "react";
import type { ComponentProps } from "react";
import type { PlayerLook } from "../game/playerLook";
import { Portrait } from "./Portrait";

export function PlayerFace(props: {
  readonly look: PlayerLook;
  readonly size: ComponentProps<typeof Portrait>["size"];
}) {
  const { look, size } = props;
  const [missing, setMissing] = useState<FigureId | null>(null);
  const figure = look.figure !== null && look.figure === missing ? "cell" : look.figure;
  return <Portrait {...look} figure={figure} size={size} onMissing={setMissing} />;
}
