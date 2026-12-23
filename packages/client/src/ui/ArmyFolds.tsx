import { aliveParty, closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { ranksOf } from "../game/army";
import { turnOld } from "../game/centrosomeView";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { ClosedLevel } from "./ClosedLevel";
import { StatGlyph } from "./TroopFigure";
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
            open={oldOpen}
            onToggle={() => {
              turnOld(oldOpen, onOld);
            }}
            controls="troops-old"
            voice={fillText(translate(lang, "centro.old.voice"), { n: count })}
            ranks={ranksOf(old)}
            testId="old-fold"
          >
            <span className="troop-figure">
              <StatGlyph name="owned" />
              {total > 0 && count}
            </span>
          </TroopFold>
        )}
        {closed.length > 0 && (
          <TroopFold
            open={closedOpen}
            onToggle={() => {
              setClosedOpen(!closedOpen);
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
      {oldOpen && children}
      {closedOpen && (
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
