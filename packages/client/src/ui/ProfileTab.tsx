import { shownPortrait } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { useEffect, useState, useSyncExternalStore } from "react";
import { noteGesture } from "../game/gestures";
import { PORTRAIT_PARTS, partLook, portraitChoices, refusedGap } from "../game/portraitChoice";
import type { PortraitChoice, PortraitPart, ToldGap } from "../game/portraitChoice";
import type { GameStore } from "../game/store";
import type { Rubric, Tab } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useOwnCell } from "../game/useOwnCell";
import type { OwnCell } from "../game/useOwnCell";
import { Portrait } from "./Portrait";
import { PortraitCase } from "./PortraitCase";
import { PortraitNote } from "./PortraitNote";
import "./ProfileTab.css";

export interface ProfilePlay {
  readonly store: Pick<GameStore, "subscribe" | "getState" | "send" | "onRefused">;
  readonly onGo: (tab: Tab, rubric: Rubric) => void;
}

interface Props extends ProfilePlay {
  readonly lang: Lang;
}

function Parts(props: {
  readonly state: PlayerState;
  readonly cell: OwnCell;
  readonly lang: Lang;
  readonly part: PortraitPart;
  readonly onPart: (part: PortraitPart) => void;
}) {
  const { state, cell, lang, part, onPart } = props;
  return (
    <div className="portrait-parts" role="group" aria-label={translate(lang, "portrait.parts")}>
      {PORTRAIT_PARTS.map((one) => (
        <button
          key={one}
          type="button"
          className={`portrait-part${one === part ? " is-on" : ""}`}
          aria-pressed={one === part}
          data-testid={`portrait-part-${one}`}
          onClick={() => {
            onPart(one);
          }}
        >
          <span className="portrait-part-image">
            <Portrait {...partLook(state, one)} {...cell} size="icon" />
          </span>
          {translate(lang, `portrait.part.${one}`)}
        </button>
      ))}
    </div>
  );
}

export function ProfileTab({ lang, store, onGo }: Props) {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const cell = useOwnCell(state);
  const [part, setPart] = useState<PortraitPart>("figure");
  const [told, setTold] = useState<ToldGap | "lost" | null>(null);
  useEffect(
    () =>
      store.onRefused((order) => {
        const gap = refusedGap(store.getState(), order);
        if (gap !== null) setTold(gap);
      }),
    [store],
  );
  const choices = portraitChoices(state, part);
  const pick = ({ id, wanted, chosen, gap }: PortraitChoice): void => {
    if (gap !== null || wanted === null) {
      noteGesture("portraitLocked");
      setTold({ part, id });
      return;
    }
    setTold(null);
    if (chosen) return;
    const order: Order = { type: "choosePortrait", ...wanted };
    if (!store.send(order).ok) setTold(refusedGap(store.getState(), order));
  };
  return (
    <>
      <div className="portrait-compose">
        <span className="portrait-preview" data-testid="portrait-preview">
          <Portrait {...shownPortrait(state)} {...cell} size="big" />
        </span>
        <Parts
          {...{ state, cell, lang, part }}
          onPart={(next) => {
            setPart(next);
            setTold(null);
          }}
        />
      </div>
      <div
        className="portrait-grid"
        role="group"
        aria-label={translate(lang, `portrait.part.${part}`)}
        data-testid="portrait-grid"
      >
        {choices.map((choice) => (
          <PortraitCase
            key={choice.id}
            {...{ choice, lang, cell }}
            named={part !== "figure"}
            aimed={told !== null && told !== "lost" && told.id === choice.id}
            onPick={() => {
              pick(choice);
            }}
          />
        ))}
      </div>
      <PortraitNote
        {...{ state, lang, told, onGo }}
        chosen={part === "figure" ? choices.find((choice) => choice.chosen) : undefined}
      />
    </>
  );
}
