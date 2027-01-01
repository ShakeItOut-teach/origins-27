import type { PlayerState } from "@o27/core";
import type { GuideWait as WaitKind } from "@o27/data/guide";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { GuideDesk } from "../game/guideDesk";
import { guideText } from "../game/guideText";
import { nextTip, tipFill, tipMark } from "../game/guideTips";
import type { Lang } from "../game/text";
import { GuideLine } from "./GuideLine";

export function GuideWait(props: {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly desk: GuideDesk;
  readonly kind: WaitKind;
  readonly line: string;
  readonly onRead: (reading: boolean) => void;
  readonly children: ReactNode;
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
  const time = (
    <small className="guide-time" data-testid="guide-time">
      {line}
    </small>
  );
  if (shown === null)
    return (
      <div className="guide-words">
        {time}
        {props.children}
      </div>
    );
  const next = nextTip(state, new Set([...desk.get().seen, tipMark(shown)]), kind);
  return (
    <div className="guide-words">
      <p role="status" data-testid="guide-tip" data-tip={shown.id}>
        <GuideLine text={guideText(lang, shown.say, tipFill(shown))} />
      </p>
      {time}
      <div className="guide-acts">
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
        {props.children}
      </div>
    </div>
  );
}
