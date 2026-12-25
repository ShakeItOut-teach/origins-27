import type { ComponentProps } from "react";
import { useMissingHead } from "../game/missingHead";
import type { PlayerLook } from "../game/playerLook";
import { Portrait } from "./Portrait";

export function PlayerFace(props: {
  readonly look: PlayerLook;
  readonly size: ComponentProps<typeof Portrait>["size"];
}) {
  const { look, size } = props;
  const [missing, setMissing] = useMissingHead();
  const figure = look.figure !== null && look.figure === missing ? "cell" : look.figure;
  return <Portrait {...look} figure={figure} size={size} onMissing={setMissing} />;
}
