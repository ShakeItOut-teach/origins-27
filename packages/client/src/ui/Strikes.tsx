import { fightingSortie, strikeOrder } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { statusTime } from "../game/cutText";
import { raidFoe, raidTime, rivalOrUnknown } from "../game/reportText";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { RaidBubble } from "./RaidBubble";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
}

export function HuntStrike({ state, lang, onOrder }: Props) {
  const hunt = fightingSortie(state, "hunt");
  if (hunt === null) return null;
  return (
    <button
      type="button"
      className="strike"
      data-testid="strike"
      onClick={() => {
        onOrder(strikeOrder(state, hunt));
      }}
    >
      <strong>{translate(lang, "action.strike")}</strong>
      <span>{statusTime(lang, "hunt.strikeHint", hunt.resolveAt - state.now)}</span>
    </button>
  );
}

export function RaidStrike({ state, lang, onOrder }: Props) {
  const raid = fightingSortie(state, "raid");
  if (raid === null) return null;
  return (
    <>
      {fightingSortie(state, "hunt") === null && (
        <div className="strike is-hint" role="status" data-testid="strike-raid">
          <strong>{translate(lang, "action.strikeRaid")}</strong>
          <span>
            {fillText(statusTime(lang, "raid.strikeHint", raid.resolveAt - state.now), {
              n: rivalOrUnknown(lang, state, raidFoe(state, raid), "inSentence", raidTime(raid)),
            })}
          </span>
        </div>
      )}
      <RaidBubble
        key={`${raid.rival}:${String(raid.arrivesAt)}`}
        fightStart={raid.arrivesAt}
        elapsedMs={state.now - raid.arrivesAt}
        label={translate(lang, "label.bubble")}
        onCatch={() => {
          onOrder(strikeOrder(state, raid));
        }}
      />
    </>
  );
}

export function Strikes(props: Props) {
  return (
    <>
      <HuntStrike {...props} />
      <RaidStrike {...props} />
    </>
  );
}
