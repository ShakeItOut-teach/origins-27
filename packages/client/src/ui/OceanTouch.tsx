import type { PlayerState } from "@o27/core";
import type { MouseEvent } from "react";
import { targetName } from "../game/cutTargets";
import { targetLine, targetVoice } from "../game/cutText";
import { onKeyFocus } from "../game/keyFocus";
import { beingTarget } from "../game/mapBeings";
import type { Being } from "../game/mapBeings";
import { spotAt } from "../game/spotStyle";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { inWindow } from "../game/worldView";
import type { Window } from "../game/worldView";
import type { CutOpen } from "./CutSheets";

export function OceanWater(props: {
  readonly lang: Lang;
  readonly moving: boolean;
  readonly onTouch: (event: MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      className="map-water"
      tabIndex={props.moving ? 0 : -1}
      aria-hidden={!props.moving}
      aria-label={translate(props.lang, "label.movePick")}
      data-testid="map-water"
      onClick={props.onTouch}
    />
  );
}

export function OceanDots(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly dots: readonly Being[];
  readonly seen: Window;
  readonly onOpen: (open: CutOpen) => void;
  readonly onSeen: (spot: { readonly x: number; readonly y: number }) => void;
}) {
  const { state, lang, onOpen, onSeen } = props;
  return props.dots
    .filter((dot) => inWindow(props.seen, dot))
    .map((dot) => {
      const target = beingTarget(state, dot);
      const line = targetLine(target, undefined, lang);
      const name = targetVoice(targetName(target, lang), target, lang);
      return (
        <button
          key={dot.id}
          type="button"
          className="map-dot"
          style={spotAt(dot.x, dot.y)}
          aria-label={fillText(translate(lang, "cut.target"), { n: name, s: line.voice })}
          data-testid="map-dot"
          data-id={dot.id}
          onClick={() => {
            onOpen({ type: "target", id: dot.id });
          }}
          onFocus={onKeyFocus(() => {
            onSeen({ x: dot.x, y: dot.y });
          })}
        />
      );
    });
}
