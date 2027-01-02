import type { PlayerState } from "@o27/core";
import type { GuideWait as WaitKind } from "@o27/data/guide";
import { useEffect, useState } from "react";
import type { GuideDesk } from "../game/guideDesk";
import { guideText } from "../game/guideText";
import { nextTip, tipFill, tipMark } from "../game/guideTips";
import type { Lang } from "../game/text";
import { fitLine } from "../game/guideFit";
import { GuideLine } from "./GuideLine";

export function GuideWait(props: {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly desk: GuideDesk;
  readonly kind: WaitKind;
  readonly line: string;
  readonly onRead: (reading: boolean) => void;
}) {
  const { lang, state, desk, kind, line, onRead } = props;
  const [tip, setTip] = useState(() => nextTip(state, desk.get().seen, kind));
  const [folded, setFolded] = useState(false);
  const shown = folded ? null : tip;
  useEffect(() => {
    if (shown !== null) desk.see(tipMark(shown));
    onRead(shown !== null);
  }, [shown, desk, onRead]);
  useEffect(
    () => () => {
      onRead(false);
    },
    [onRead],
  );
  if (shown === null)
    return (
      <p role="timer" data-testid="guide-time" ref={fitLine()}>
        {line}
      </p>
    );
  const next = nextTip(state, new Set([...desk.get().seen, tipMark(shown)]), kind);
  return (
    <>
      <p role="status" data-testid="guide-tip" data-tip={shown.id} ref={fitLine()}>
        <GuideLine text={guideText(lang, shown.say, tipFill(shown))} />
      </p>
      <div className="guide-tips">
        {next !== null && (
          <button
            type="button"
            className="button button-quiet"
            data-testid="guide-tip-next"
            onClick={() => {
              setTip(next);
            }}
          >
            {guideText(lang, "guide.tipNext")}
          </button>
        )}
        <button
          type="button"
          className="button button-quiet"
          data-testid="guide-tip-skip"
          onClick={() => {
            setFolded(true);
          }}
        >
          {guideText(lang, "guide.tipSkip")}
        </button>
      </div>
    </>
  );
}
