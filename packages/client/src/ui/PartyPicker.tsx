import { leaderAway, lockedSize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { contenders } from "@o27/core/hero-page";
import type { Order, TroopId } from "@o27/data";
import { useId } from "react";
import { rowsOf } from "../game/army";
import { formatFactor } from "../game/cutText";
import { heroName } from "../game/heroView";
import { keepKeyboard } from "../game/keyboardRoom";
import type { Shortcut } from "../game/partyChoice";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { PartyPick } from "../game/useParty";
import { HeroStrip } from "./HeroStrip";
import { LineIcon } from "./LineIcon";
import { LockedCount } from "./LockedCount";
import { TroopSlider } from "./TroopSlider";
import "./PartyPicker.css";

const LABELS = {
  all: "party.all",
  third: "party.third",
  just: "cut.fore.justEnough",
} as const;

export function PartyShortcuts(props: {
  readonly lang: Lang;
  readonly pick: PartyPick;
  readonly just: boolean;
  readonly why: string;
}) {
  const { lang, pick, just } = props;
  const whyId = useId();
  const stuck = just && pick.best === null;
  const shown: readonly Shortcut[] = just ? ["all", "third", "just"] : ["all", "third"];
  return (
    <div className="party-quick">
      <div
        className="party-shortcuts"
        role="group"
        aria-label={translate(lang, "label.party")}
        data-just={just ? "" : undefined}
      >
        {shown.map((by) => (
          <button
            key={by}
            type="button"
            className="button button-small button-quiet"
            aria-pressed={pick.mark === by}
            aria-describedby={by === "just" && stuck ? whyId : undefined}
            disabled={by === "just" && stuck}
            data-testid={by === "just" ? "forecast-just" : `party-${by}`}
            onMouseDown={keepKeyboard}
            onClick={() => {
              pick.choose(by);
            }}
          >
            {by === "just" && <LineIcon name="fit" />}
            {translate(lang, LABELS[by])}
          </button>
        ))}
      </div>
      {stuck && (
        <p id={whyId} className="party-why" data-testid="forecast-short">
          {props.why}
        </p>
      )}
    </div>
  );
}

export function PartyLeader(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => boolean;
}) {
  const { state, lang } = props;
  const hero = state.heroes.offense;
  const away = leaderAway(state);
  if (contenders(state, "offense").length === 0) return null;
  return (
    <div className="party-leader" data-testid={away ? "leader-away" : "party-leader"}>
      <LineIcon name="attack" size={20} />
      <HeroStrip {...props} slot="offense" gesture="heroPicked" />
      {away && hero !== null && (
        <p className="voice-only">
          {fillText(translate(lang, "hero.leads"), { h: heroName(lang, hero) })}
        </p>
      )}
    </div>
  );
}

export function PartyRows(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly pick: PartyPick;
  readonly counter?: ((troop: TroopId) => number | null) | undefined;
}) {
  const { state, lang, pick } = props;
  const locked = lockedSize(state);
  return (
    <div className="party-rows" data-testid="party-rows">
      {rowsOf(state.troops).map((id) => {
        const counter = props.counter?.(id) ?? null;
        return (
          <TroopSlider
            key={id}
            lang={lang}
            troop={id}
            size="line"
            value={pick.party[id]}
            min={0}
            max={state.troops[id]}
            label={translate(lang, `troop.${id}.name`)}
            onValue={(value, by) => {
              pick.set(id, value, by);
            }}
          >
            {counter !== null && (
              <small className="party-counter" data-testid={`party-counter-${id}`}>
                {fillText(translate(lang, "cut.times"), { n: formatFactor(counter, lang) })}
              </small>
            )}
          </TroopSlider>
        );
      })}
      {locked > 0 && (
        <p className="party-locked">
          <LockedCount lang={lang} locked={locked} testId="party-locked" />
          <span aria-hidden="true">{translate(lang, "party.locked")}</span>
        </p>
      )}
    </div>
  );
}
