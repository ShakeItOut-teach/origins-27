import { shownPortrait } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import type { Order } from "@o27/data";
import { useSyncExternalStore } from "react";
import { noteGesture } from "../game/gestures";
import { ownCell } from "../game/ownCell";
import type { OwnCell } from "../game/ownCell";
import { ownLook, wearsOwnCell } from "../game/playerLook";
import { PORTRAIT_PARTS, partLook, portraitChoices, refusedGap } from "../game/portraitChoice";
import type { PortraitChoice, PortraitPart, ToldGap } from "../game/portraitChoice";
import type { GameStore } from "../game/store";
import type { Rubric, Tab } from "../game/tabs";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Naming } from "../game/useNaming";
import { NameHead } from "./NameHead";
import { TrueCell } from "./TrueCell";
import { PlayerFace } from "./PlayerFace";
import { PortraitCase } from "./PortraitCase";
import { PortraitNote } from "./PortraitNote";

export interface ProfilePlay {
  readonly store: Pick<GameStore, "subscribe" | "getState" | "send" | "onRefused">;
  readonly onGo: (tab: Tab, rubric: Rubric) => void;
}

export type Told = ToldGap | "lost" | null;

const isOwnFigure = (figure: string): boolean => figure === PLAIN_PORTRAIT.figure;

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
          className={`glyph-button portrait-part${one === part ? " is-on" : ""}`}
          aria-pressed={one === part}
          data-testid={`portrait-part-${one}`}
          onClick={() => {
            onPart(one);
          }}
        >
          <span className="portrait-part-image">
            {one === "figure" && isOwnFigure(shownPortrait(state).figure) ? (
              <TrueCell {...{ state, lang }} size="icon" />
            ) : (
              <PlayerFace look={{ ...partLook(state, one), ...cell }} size="icon" />
            )}
          </span>
          {translate(lang, `portrait.part.${one}`)}
        </button>
      ))}
    </div>
  );
}

interface Props extends ProfilePlay {
  readonly lang: Lang;
  readonly part: PortraitPart;
  readonly told: Told;
  readonly naming?: Naming | null;
  readonly onPart: (part: PortraitPart) => void;
  readonly onTold: (told: Told) => void;
}

export function PortraitCompose(props: Props) {
  const { lang, store, part, told, naming = null, onGo, onPart, onTold } = props;
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const cell = ownCell(state);
  const worn = ownLook(state);
  const choices = portraitChoices(state, part);
  const pick = ({ id, wanted, chosen, gap }: PortraitChoice): void => {
    if (gap !== null || wanted === null) {
      noteGesture("portraitLocked");
      onTold({ part, id });
      return;
    }
    onTold(null);
    naming?.hush();
    if (chosen) return;
    const order: Order = { type: "choosePortrait", ...wanted };
    if (!store.send(order).ok) onTold(refusedGap(store.getState(), order));
  };
  const write = (from: string): void => {
    onTold(null);
    naming?.write(from);
  };
  return (
    <>
      {naming !== null && <NameHead {...{ state, lang }} naming={{ ...naming, write }} />}
      <div className="portrait-compose">
        <span className="portrait-preview" data-testid="portrait-preview">
          {wearsOwnCell(worn) ? (
            <TrueCell {...{ state, lang }} size="big" />
          ) : (
            <PlayerFace look={worn} size="big" />
          )}
        </span>
        <Parts {...{ state, cell, lang, part, onPart }} />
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
            own={part === "figure" && isOwnFigure(choice.id) ? state : undefined}
            named={part !== "figure"}
            aimed={told !== null && told !== "lost" && told.id === choice.id}
            onPick={() => {
              pick(choice);
            }}
          />
        ))}
      </div>
      <PortraitNote
        {...{ state, lang, told, naming, onGo }}
        chosen={part === "figure" ? choices.find((choice) => choice.chosen) : undefined}
      />
    </>
  );
}
