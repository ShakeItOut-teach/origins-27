import type { PlayerState } from "@o27/core";
import type { ResourceId } from "@o27/data";
import type { Hunger } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { keepKeyboard } from "../game/keyboardRoom";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { TroopCost } from "./TroopFigure";

export function TrayPrice(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly hunger: Hunger | null;
}) {
  const { state, lang, cost, hunger } = props;
  const voice = hunger?.short === true ? "centro.voice.famine" : "centro.voice.upkeep";
  return (
    <p className="troop-tray-price">
      <TroopCost {...{ state, cost, lang }} testId="troop-cost" />
      {hunger !== null && (
        <span
          className={`troop-figure troop-tray-hunger${hunger.short ? " is-missing" : ""}`}
          role="img"
          aria-label={fillText(centrosomeText(lang, voice), { n: hunger.said })}
          data-testid="tray-hunger"
        >
          <LineIcon name={hunger.short ? "famine" : "upkeep"} size={20} />
          {hunger.text}
        </span>
      )}
    </p>
  );
}

export interface TrayHeld {
  readonly disabled: boolean;
  readonly "aria-describedby": string | undefined;
}

export function TrayGo(props: {
  readonly lang: Lang;
  readonly count: number;
  readonly label: PageTextKey;
  readonly time: { readonly text: string; readonly voice: PageTextKey } | null;
  readonly held: TrayHeld;
  readonly testId: string;
  readonly stacked?: boolean;
}) {
  const { lang, count, label, time, held } = props;
  const say = (n: string): string => fillText(centrosomeText(lang, label), { n });
  return (
    <button
      type="submit"
      className="button troop-tray-go"
      data-stacked={props.stacked === true ? "" : undefined}
      data-testid={props.testId}
      onMouseDown={keepKeyboard}
      {...held}
    >
      <span role="img" aria-label={say(formatCount(count, lang))}>
        {say(formatShortCount(count, lang))}
      </span>
      {time !== null && (
        <span
          className="troop-figure"
          role="img"
          aria-label={fillText(centrosomeText(lang, time.voice), { d: time.text })}
          data-testid="troop-time"
        >
          <LineIcon name="time" size={20} />
          {time.text}
        </span>
      )}
    </button>
  );
}
