import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { missingText } from "../game/cutText";
import { noteGesture } from "../game/gestures";
import { keepKeyboard } from "../game/keyboardRoom";
import type { SendOffer } from "../game/sendText";
import { shortfall } from "../game/targetForecast";
import type { Fight, Shortfall } from "../game/targetForecast";
import { fillText, formatCount, formatShortCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { PartyPick } from "../game/useParty";
import { LineIcon } from "./LineIcon";
import { SendFact } from "./SendFact";
import { TargetForecast } from "./TargetForecast";
import { TroopIcon } from "./TroopGlyph";

type Adding = NonNullable<Shortfall["add"]>;

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly pick: PartyPick;
  readonly blocked: { readonly text: string; readonly testId: string } | null;
  readonly fight?: Fight | undefined;
  readonly why?: string | undefined;
  readonly spy?: { readonly first: boolean; readonly button: ReactNode } | undefined;
  readonly note?: string | undefined;
  readonly label: string;
  readonly offer?: SendOffer | undefined;
  readonly testId: string;
  readonly onSend: () => void;
}

export function SendDock(props: Props) {
  const { state, lang, pick, blocked, fight } = props;
  const free = blocked === null;
  const going = free && pick.count > 0;
  const offer = free ? props.offer : undefined;
  const missing = going && fight !== undefined ? shortfall(fight, pick.party, state.troops) : null;
  const line = (
    <>
      {props.label}
      {going && (
        <>
          <LineIcon name="cells" size={20} />
          <b>{formatShortCount(pick.count, lang)}</b>
        </>
      )}
    </>
  );
  return (
    <>
      {free && <DockSaid {...props} missing={missing} />}
      {props.note !== undefined && <p className="send-note">{props.note}</p>}
      <div className="send-actions">
        <FirstButton {...{ lang, pick }} spy={props.spy} add={missing?.add ?? null} />
        <div className="send-side">
          {!free && (
            <p className="send-why" id={blocked.testId} data-testid={blocked.testId}>
              {blocked.text}
            </p>
          )}
          <button
            type="button"
            className={`button send-go${offer === undefined ? "" : " is-offered"}`}
            disabled={!going}
            aria-describedby={blocked?.testId}
            data-testid={props.testId}
            onMouseDown={keepKeyboard}
            onClick={props.onSend}
          >
            {offer === undefined ? line : <span className="send-line">{line}</span>}
            {offer !== undefined && (
              <small data-testid="send-offer">
                {offer.word}{" "}
                <SendFact lang={lang} icon="energy" name="label.energy" value={offer.energy} />
              </small>
            )}
          </button>
        </div>
      </div>
    </>
  );
}

function DockSaid(props: Props & { readonly missing: Shortfall | null }) {
  const { state, lang, pick, fight, missing } = props;
  if (fight === undefined)
    return (
      <p className="send-note send-empty" data-testid="send-empty">
        {pick.count === 0 && translate(lang, "cut.fore.empty")}
      </p>
    );
  return (
    <TargetForecast
      {...{ lang, fight }}
      party={pick.party}
      troops={state.troops}
      missing={missing === null ? null : missingSaid(missing, pick, props.why, lang)}
    />
  );
}

function FirstButton(
  props: Pick<Props, "lang" | "pick" | "spy"> & { readonly add: Adding | null },
) {
  const { lang, pick, spy, add } = props;
  const button = spy?.button ?? null;
  if (button !== null && (spy?.first === true || add === null)) return button;
  return add === null ? null : <AddButton {...{ lang, pick, add }} />;
}

function missingSaid(
  { need, add }: Shortfall,
  pick: PartyPick,
  why: string | undefined,
  lang: Lang,
): string | null {
  if (add !== null) return missingText({ need, add }, lang);
  return pick.best === null ? (why ?? null) : null;
}

function AddButton(props: { readonly lang: Lang; readonly pick: PartyPick; readonly add: Adding }) {
  const { lang, pick, add } = props;
  const n = formatCount(add.count, lang);
  return (
    <button
      type="button"
      className="button button-quiet"
      aria-label={fillText(translate(lang, "cut.fore.adding"), {
        n,
        t: translate(lang, `troop.${add.troop}.name`),
      })}
      data-testid="forecast-add"
      onMouseDown={keepKeyboard}
      onClick={() => {
        noteGesture("forecastAdd");
        pick.set(add.troop, pick.party[add.troop] + add.count, "added");
      }}
    >
      <b>{fillText(translate(lang, "centro.lot.add"), { n })}</b>
      <TroopIcon id={add.troop} size={32} />
    </button>
  );
}
