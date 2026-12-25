import { trainingCost, trainingRefusal } from "@o27/core";
import type { ClosedRank, PlayerState } from "@o27/core";
import type { OrganelleId, TroopId } from "@o27/data";
import { useId } from "react";
import type { RefObject } from "react";
import { birthTime } from "../game/centrosome";
import { ONE_BIRTH, birthCount, birthLimit, birthMax, hungerMore } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import type { Place } from "../game/tabs";
import { fillText } from "../game/text";
import type { Lang } from "../game/text";
import { useTray } from "../game/useTray";
import { ClosedPath } from "./ClosedPath";
import { RankWait } from "./RankNeeds";
import { TrayGo, TrayPrice } from "./TrayParts";
import { TroopRefusal } from "./TroopRefusal";
import { TroopSlider } from "./TroopSlider";
import "./TroopTray.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly closed: ClosedRank | null;
  readonly asked: Asked;
  readonly fieldRef: RefObject<HTMLInputElement | null>;
  readonly onAsked: (asked: Asked) => void;
  readonly onLaunch: (asked: Asked) => void;
  readonly onOpen: (id: OrganelleId) => void;
  readonly onGo: (place: Place) => void;
  readonly onResearch: () => void;
}

function Refusal(props: Props & { readonly id: string; readonly count: number }) {
  const { state, lang, troop, closed, id, count, onOpen, onGo, onResearch } = props;
  if (closed !== null)
    return <ClosedPath {...{ lang, id, onResearch }} level={closed} now={state.now} />;
  const full = trainingRefusal(state, troop, count) === "busy";
  return (
    <TroopRefusal {...{ state, lang, id, full, onOpen, onGo }} cost={trainingCost(troop, count)} />
  );
}

export function TroopTray(props: Props) {
  const { state, lang, troop, closed, fieldRef, asked, onAsked, onLaunch } = props;
  const t = (key: PageTextKey): string => centrosomeText(lang, key);
  const why = useId();
  const wait = useId();
  const count = birthCount(state, troop, asked);
  const refused = trainingRefusal(state, troop, count) !== null;
  const { formRef, form, slider } = useTray({
    ...{ asked, count, refused, fieldRef, onAsked, onLaunch },
  });
  const reasons = closed === null ? why : `${why} ${wait}`;
  const held = { disabled: refused, "aria-describedby": refused ? reasons : undefined };
  const time = { text: birthTime(state, troop, count, lang), voice: "centro.voice.birth" } as const;
  return (
    <form ref={formRef} {...form}>
      <TroopSlider
        {...{ lang, troop, fieldRef }}
        {...slider}
        size="large"
        value={count}
        min={1}
        max={birthMax(state, troop)}
        limit={birthLimit(state, troop)}
        label={t("centro.lots")}
        voice={closed === null ? undefined : fillText(t("centro.closed.voice"), { n: closed.rank })}
        instead={refused ? <Refusal {...props} id={why} count={count} /> : undefined}
      />
      {closed === null ? (
        <TrayPrice
          {...{ state, lang }}
          cost={trainingCost(troop, count)}
          hunger={hungerMore(state, troop, count, lang)}
        />
      ) : (
        <div className="troop-tray-price" id={wait}>
          <RankWait state={state} lang={lang} missing={closed.missing} />
        </div>
      )}
      <div className="troop-tray-actions">
        <button
          type="button"
          className="button button-quiet troop-tray-one"
          aria-label={fillText(t("centro.lot.go"), { n: 1 })}
          data-testid={`troop-one-${troop}`}
          onMouseDown={keepKeyboard}
          onClick={() => {
            onLaunch(ONE_BIRTH);
          }}
          {...held}
        >
          {fillText(t("centro.lot.add"), { n: 1 })}
        </button>
        <TrayGo
          {...{ lang, count, held, testId: `train-${troop}` }}
          label="centro.lot.go"
          time={closed === null ? time : null}
        />
      </div>
    </form>
  );
}
