import type { CutTarget } from "../game/cutTargets";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { CutArt } from "./CutArt";
import { SideShape } from "./SideShape";
import "./TargetHead.css";

export function TargetHead({ target, lang }: { readonly target: CutTarget; readonly lang: Lang }) {
  return (
    <div className={`target-head is-${target.side}`} data-testid="target-head">
      <CutArt art={target.art} size="big" />
      <p className="target-kicker">
        <SideShape side={target.side} />
        <span className="voice-only">
          {fillText(translate(lang, "cut.kicker"), {
            s: translate(lang, `cut.side.${target.side}`),
            k: translate(lang, `cut.kind.${target.kind}`),
          })}
        </span>
      </p>
    </div>
  );
}
