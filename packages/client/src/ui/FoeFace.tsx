import type { BattleFoe } from "../game/battleFoe";
import { PreyIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { RivalVignette } from "./RivalVignette";
import { SideMark } from "./SideMark";
import "./FoeFace.css";

export function FoeFace({ foe }: { readonly foe: BattleFoe }) {
  return (
    <span className={`foe-face is-${foe.camp}`} aria-hidden="true" data-testid="foe-face">
      <Portrait foe={foe} />
      <SideMark camp={foe.camp} />
    </span>
  );
}

function Portrait({ foe }: { readonly foe: BattleFoe }) {
  if (foe.prey === null) return <RivalVignette hue={foe.hue} seed={foe.seed} />;
  if (foe.prey === "unseen") return <LineIcon name="attack" size={24} />;
  return <PreyIcon kind={foe.prey} />;
}
