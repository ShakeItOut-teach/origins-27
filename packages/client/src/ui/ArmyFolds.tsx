import { aliveParty, closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { ranksOf } from "../game/army";
import { turnFold } from "../game/centrosomeView";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ClosedLevel } from "./ClosedLevel";
import { StatGlyph, TroopFigure } from "./TroopFigure";
import { TroopFold } from "./TroopFold";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly old: readonly TroopId[];
  readonly oldOpen: boolean;
  readonly onOld: (open: boolean) => void;
  readonly onResearch: () => void;
  readonly children: ReactNode;
}

export function ArmyFolds({ state, lang, old, oldOpen, onOld, onResearch, children }: Props) {
  const [closedOpen, setClosedOpen] = useState(false);
  const [asked, setAsked] = useState<number | null>(null);
  const alive = aliveParty(state);
  const closed = closedRanks(state);
  if (old.length === 0 && closed.length === 0) return null;
  const total = old.reduce((sum, id) => sum + alive[id], 0);
  const count = formatCount(total, lang);
  return (
    <>
      <div className="troop-folds">
        {old.length > 0 && (
          <TroopFold
            lang={lang}
            open={oldOpen}
            onToggle={() => {
              turnFold(oldOpen, "oldTroops", onOld);
            }}
            controls="troops-old"
            voice={translate(lang, "centro.old.voice")}
            ranks={ranksOf(old)}
            testId="old-fold"
          >
            {total > 0 && (
              <TroopFigure
                glyph="owned"
                value={count}
                voice={fillText(translate(lang, "centro.voice.owned"), { n: count })}
              />
            )}
          </TroopFold>
        )}
        {closed.length > 0 && (
          <TroopFold
            lang={lang}
            open={closedOpen}
            onToggle={() => {
              turnFold(closedOpen, "closedTroops", setClosedOpen);
            }}
            controls="troops-closed"
            voice={translate(lang, "centro.closed.fold")}
            ranks={closed.map((level) => level.rank)}
            testId="closed-fold"
          >
            <StatGlyph name="lock" />
          </TroopFold>
        )}
      </div>
      {old.length > 0 && oldOpen && children}
      {closed.length > 0 && closedOpen && (
        <ul className="troop-list" id="troops-closed">
          {closed.map((level) => (
            <ClosedLevel
              key={level.rank}
              level={level}
              now={state.now}
              lang={lang}
              onResearch={onResearch}
              asked={asked === level.rank}
              onAsk={setAsked}
            />
          ))}
        </ul>
      )}
    </>
  );
}
