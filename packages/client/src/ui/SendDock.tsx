import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { missingText } from "../game/cutText";
import { noteGesture } from "../game/gestures";
import { keepKeyboard } from "../game/keyboardRoom";
import { shortfall } from "../game/targetForecast";
import type { Fight, Shortfall } from "../game/targetForecast";
import { fillText, formatCount, formatShortCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { PartyPick } from "../game/useParty";
import { LineIcon } from "./LineIcon";
import { TargetForecast } from "./TargetForecast";
import { TroopIcon } from "./TroopGlyph";

type Adding = NonNullable<Shortfall["add"]>;

export function SendDock(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly pick: PartyPick;
  readonly blocked: { readonly text: string; readonly testId: string } | null;
  readonly fight?: Fight | undefined;
  readonly why?: string | undefined;
  readonly spy?: { readonly first: boolean; readonly button: ReactNode } | undefined;
  readonly note?: string | undefined;
  readonly label: string;
  readonly testId: string;
  readonly onSend: () => void;
}) {
  const { state, lang, pick, blocked, fight } = props;
  const free = blocked === null;
  const missing =
    free && fight !== undefined && pick.count > 0
      ? shortfall(fight, pick.party, state.troops)
      : null;
  const add = missing?.add ?? null;
  const spy = props.spy?.button ?? null;
  return (
    <>
      {free && fight !== undefined && (
        <TargetForecast
          {...{ lang, fight }}
          party={pick.party}
          troops={state.troops}
          missing={missing === null ? null : missingSaid(missing, pick, props.why, lang)}
        />
      )}
      {blocked !== null && (
        <p className="send-why" data-testid={blocked.testId}>
          {blocked.text}
        </p>
      )}
      {free && fight === undefined && (
        <p className="send-note send-empty" data-testid="send-empty">
          {pick.count === 0 && translate(lang, "cut.fore.empty")}
        </p>
      )}
      {props.note !== undefined && <p className="send-note">{props.note}</p>}
      <div className="send-actions">
        {spy !== null && (props.spy?.first === true || add === null)
          ? spy
          : add !== null && <AddButton {...{ lang, pick, add }} />}
        <button
          type="button"
          className="button send-go"
          disabled={!free || pick.count === 0}
          data-testid={props.testId}
          onMouseDown={keepKeyboard}
          onClick={props.onSend}
        >
          {props.label}
          {free && pick.count > 0 && (
            <>
              <LineIcon name="cells" size={20} />
              <b>{formatShortCount(pick.count, lang)}</b>
            </>
          )}
        </button>
      </div>
    </>
  );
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
