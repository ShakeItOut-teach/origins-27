import type { CutSide } from "../game/cutTargets";
import "./SideShape.css";

export function SideShape({ side }: { readonly side: CutSide | "you" }) {
  return <i className={`side-shape is-${side}`} data-testid="cut-side-shape" data-side={side} />;
}
