import { trainingCost, trainingRefusal } from "@o27/core";
import type { ClosedRank, PlayerState } from "@o27/core";
import type { OrganelleId, TroopId } from "@o27/data";
import { useId, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { birthTime } from "../game/centrosome";
import { ONE_BIRTH, birthCount, birthLimit, birthMax, hungerMore } from "../game/centrosomeView";
import type { Asked } from "../game/centrosomeView";
import { isTooSoon } from "../game/doubleSend";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import type { Place } from "../game/tabs";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { useKeyboardRoom } from "../game/useKeyboardRoom";
import { ClosedPath } from "./ClosedPath";
import { LineIcon } from "./LineIcon";
import { RankWait } from "./RankNeeds";
import { TroopCost } from "./TroopFigure";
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

type Births = Pick<Props, "state" | "lang" | "troop"> & { readonly count: number };

function Duration({ state, lang, troop, count }: Births) {
  const birth = birthTime(state, troop, count, lang);
  return (
    <span
      className="troop-figure"
      role="img"
      aria-label={fillText(centrosomeText(lang, "centro.voice.birth"), { d: birth })}
      data-testid="troop-time"
    >
      <LineIcon name="time" size={20} />
      {birth}
    </span>
  );
}

function Price({ state, lang, troop, count }: Births) {
  const hunger = hungerMore(state, troop, count, lang);
  const voice = hunger.short ? "centro.voice.famine" : "centro.voice.upkeep";
  return (
    <p className="troop-tray-price">
      <TroopCost state={state} cost={trainingCost(troop, count)} lang={lang} testId="troop-cost" />
      <span
        className={`troop-figure troop-tray-hunger${hunger.short ? " is-missing" : ""}`}
        role="img"
        aria-label={fillText(centrosomeText(lang, voice), { n: hunger.said })}
        data-testid="tray-hunger"
      >
        <LineIcon name={hunger.short ? "famine" : "upkeep"} size={20} />
        {hunger.text}
      </span>
    </p>
  );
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
  const formRef = useRef<HTMLFormElement>(null);
  const lastSent = useRef<number | null>(null);
  const unslid = useRef<Asked | null>(null);
  const why = useId();
  const wait = useId();
  const keyboard = useKeyboardRoom();
  const [quiet, setQuiet] = useState(false);
  const count = birthCount(state, troop, asked);
  const refused = trainingRefusal(state, troop, count) !== null;
  const reasons = closed === null ? why : `${why} ${wait}`;
  const held = { disabled: refused, "aria-describedby": refused ? reasons : undefined };
  return (
    <form
      ref={formRef}
      className={`troop-tray${keyboard > 0 ? " is-lifted" : ""}`}
      style={{ "--keyboard": `${String(keyboard)}px` } as CSSProperties}
      tabIndex={-1}
      data-quiet={quiet ? "" : undefined}
      data-testid="troop-tray"
      onSubmit={(event) => {
        event.preventDefault();
        if (refused || isTooSoon(lastSent.current, event.timeStamp)) return;
        lastSent.current = event.timeStamp;
        onLaunch({ count, by: asked.by });
        setQuiet(keyboard > 0);
        if (document.activeElement === fieldRef.current)
          formRef.current?.focus({ preventScroll: true });
      }}
    >
      <TroopSlider
        {...{ lang, troop, fieldRef }}
        size="large"
        value={count}
        min={1}
        max={birthMax(state, troop)}
        limit={birthLimit(state, troop)}
        label={t("centro.lots")}
        voice={closed === null ? undefined : fillText(t("centro.closed.voice"), { n: closed.rank })}
        instead={refused ? <Refusal {...props} id={why} count={count} /> : undefined}
        onHold={() => {
          unslid.current = asked;
        }}
        onValue={(value, by) => {
          if (by !== "undone") onAsked({ count: value, by });
          else onAsked(asked.by === "slid" ? (unslid.current ?? asked) : asked);
        }}
      />
      {closed === null ? (
        <Price {...{ state, lang, troop, count }} />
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
        <button
          type="submit"
          className="button troop-tray-go"
          data-testid={`train-${troop}`}
          onMouseDown={keepKeyboard}
          {...held}
        >
          <span
            role="img"
            aria-label={fillText(t("centro.lot.go"), { n: formatCount(count, lang) })}
          >
            {fillText(t("centro.lot.go"), { n: formatShortCount(count, lang) })}
          </span>
          {closed === null && <Duration {...{ state, lang, troop, count }} />}
        </button>
      </div>
    </form>
  );
}
