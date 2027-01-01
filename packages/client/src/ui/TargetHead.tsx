import type { CutTarget } from "../game/cutTargets";
import { sideVoice } from "../game/cutText";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { CutArt } from "./CutArt";
import { SideShape } from "./SideShape";
import "./TargetHead.css";

export function TargetHead({ target, lang }: { readonly target: CutTarget; readonly lang: Lang }) {
  return (
    <div className={`target-head is-${target.side}`} data-testid="target-head">
      <CutArt art={target.art} size="big" isProtected={target.isProtected} />
      <p className="target-kicker">
        <SideShape side={target.side} />
        <span className="voice-only">
          {fillText(translate(lang, "cut.kicker"), {
            s: sideVoice(target, lang),
            k: translate(lang, `cut.kind.${target.kind}`),
          })}
        </span>
      </p>
    </div>
  );
}
