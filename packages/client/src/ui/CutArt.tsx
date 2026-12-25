import type { ComponentProps } from "react";
import type { TargetArt } from "../game/cutTargets";
import { PlayerFace } from "./PlayerFace";

export function CutArt(props: {
  readonly art: TargetArt;
  readonly size: ComponentProps<typeof PlayerFace>["size"];
}) {
  const { art, size } = props;
  if (typeof art === "string") {
    return (
      <img className="cut-art" src={art} alt="" draggable={false} loading="lazy" decoding="async" />
    );
  }
  return (
    <span className="cut-art">
      <PlayerFace look={art} size={size} />
    </span>
  );
}
