import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";
import { useId } from "react";
import type { RefObject } from "react";
import type { Asked } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import {
  reachesFar,
  spliceCount,
  spliceLimit,
  spliceMax,
  spliceRefusalKind,
  spliceView,
} from "../game/splice";
import type { Splice } from "../game/splice";
import type { Place } from "../game/tabs";
import type { Lang } from "../game/text";
import { useTray } from "../game/useTray";
import { SpliceRefusal } from "./SpliceRefusal";
import { TrayGo, TrayPrice } from "./TrayParts";
import { TroopSlider } from "./TroopSlider";
import "./TroopTray.css";
import "./SpliceTray.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly splice: Splice;
  readonly top: boolean;
  readonly asked: Asked;
  readonly queueSeen: boolean;
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly onTop: (top: boolean) => void;
  readonly onAsked: (asked: Asked) => void;
  readonly onLaunch: (asked: Asked) => void;
  readonly onQueue: () => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
}

export function SpliceTray(props: Props) {
  const { state, lang, splice, top, asked, fieldRef, onAsked, onLaunch } = props;
  const { queueSeen, onTop, onQueue, onOpen, onGo } = props;
  const why = useId();
  const count = spliceCount(state, splice, asked);
  const kind = spliceRefusalKind(state, splice, count);
  const { cost, time, hunger } = spliceView(state, splice, count, lang);
  const refused = kind !== null;
  const { formRef, form, slider } = useTray({
    ...{ asked, count, refused, fieldRef, onAsked, onLaunch },
  });
  const far = reachesFar(state);
  return (
    <form ref={formRef} {...form}>
      <TroopSlider
        {...{ lang, fieldRef }}
        {...slider}
        troop={splice.troop}
        size="large"
        value={count}
        min={1}
        max={spliceMax(state, splice)}
        limit={spliceLimit(state, splice)}
        label={centrosomeText(lang, "splice.count")}
        instead={
          kind === null ? undefined : (
            <SpliceRefusal
              {...{ state, lang, kind, cost, queueSeen, onQueue, onOpen, onGo }}
              id={why}
            />
          )
        }
      />
      <TrayPrice {...{ state, lang, cost, hunger }} />
      <div className="troop-tray-actions" data-alone={far ? undefined : ""}>
        {far && (
          <button
            type="button"
            className="button button-quiet splice-top"
            aria-pressed={top}
            data-testid="splice-top"
            onMouseDown={keepKeyboard}
            onClick={() => {
              onTop(!top);
            }}
          >
            {centrosomeText(lang, "splice.top")}
          </button>
        )}
        <TrayGo
          {...{ lang, count }}
          stacked
          label="splice.go"
          time={{ text: time, voice: "fact.duration" }}
          held={{ disabled: refused, "aria-describedby": refused ? why : undefined }}
          testId={`splice-${splice.troop}`}
        />
      </div>
    </form>
  );
}
