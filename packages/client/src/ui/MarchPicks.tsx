import type { PlayerState } from "@o27/core";
import { useId } from "react";
import { fillText, formatDuration, formatShortCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { heroName } from "../game/heroView";
import { keepKeyboard } from "../game/keyboardRoom";
import { marchFacts, marchName, marchesOff, plannedStatus } from "../game/marchFacts";
import { marchText } from "../game/marchText";
import type { MarchPick } from "../game/useMarch";
import type { PartyPick } from "../game/useParty";
import { LeadMedal } from "./LeadMedal";
import "./MarchPicks.css";

export function MarchPicks(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly march: MarchPick;
  readonly pick: PartyPick;
}) {
  const { state, lang, march, pick } = props;
  const whyId = useId();
  const why = marchesOff(lang, state, march.views);
  return (
    <>
      <div
        className="march-picks"
        role="group"
        aria-label={marchText(lang, "march.pick")}
        data-testid="march-picks"
      >
        {march.views.map((view) => {
          const out = view.status === "out";
          const isEmpty = view.status === "empty";
          const isOff = out || isEmpty;
          const left = Math.max(0, (view.sortie?.returnsAt ?? 0) - state.now);
          const said = [
            view.lead === null ? marchText(lang, "march.noHero") : heroName(lang, view.lead),
            ...marchFacts(lang, view).map((fact) => fact.label),
            plannedStatus(lang, state, view),
          ];
          return (
            <button
              key={view.march}
              type="button"
              className="button-quiet march-pick"
              aria-pressed={march.index === view.march}
              aria-label={said.reduce(
                (a, b) => fillText(translate(lang, "hero.stripLabel"), { a, b }),
                marchName(lang, view.march),
              )}
              aria-describedby={isOff ? whyId : undefined}
              disabled={isOff}
              data-status={view.status}
              data-testid={`march-pick-${String(view.march + 1)}`}
              onMouseDown={keepKeyboard}
              onClick={() => {
                march.choose(view.march);
                pick.take(view.party);
              }}
            >
              <LeadMedal hero={view.lead} />
              <span className="march-pick-name">{marchName(lang, view.march)}</span>
              <span className="march-pick-count">
                {out && formatDuration(left, lang)}
                {isEmpty && marchText(lang, "march.empty")}
                {!isOff && formatShortCount(view.size, lang)}
              </span>
            </button>
          );
        })}
      </div>
      {why !== "" && (
        <p id={whyId} className="party-why" data-testid="march-why">
          {why}
        </p>
      )}
    </>
  );
}
