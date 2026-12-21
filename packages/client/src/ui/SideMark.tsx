import type { CutSide } from "../game/cutTargets";
import { SideShape } from "./SideShape";
import "./SideMark.css";

/** La forme du camp d'en face, au coin de son portrait, sur un rond du panneau qui la détache. */
export function SideMark({ camp }: { readonly camp: CutSide }) {
  return (
    <span className="side-mark" aria-hidden="true" data-testid="side-mark" data-camp={camp}>
      <SideShape side={camp} />
    </span>
  );
}
