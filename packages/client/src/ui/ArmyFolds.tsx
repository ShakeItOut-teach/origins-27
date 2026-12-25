import { aliveParty, closedRanks } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { useState } from "react";
import type { ReactNode } from "react";
import { ranksOf } from "../game/army";
import { turnFold } from "../game/centrosomeView";
import { line } from "../game/facts";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { useReveal } from "../game/useReveal";
import { ClosedLevel } from "./ClosedLevel";
import { RankTag } from "./RankTag";
import { TroopLine } from "./TroopLine";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly old: readonly TroopId[];
  readonly oldOpen: boolean;
  readonly onOld: (open: boolean) => void;
  readonly onResearch: () => void;
  readonly children: ReactNode;
}

function Ranks({ ranks, lang }: { readonly ranks: readonly number[]; readonly lang: Lang }) {
  return ranks.map((rank) => (
    <RankTag key={rank} rank={rank} voice={fillText(translate(lang, "fact.level"), { n: rank })} />
  ));
}

export function ArmyFolds({ state, lang, old, oldOpen, onOld, onResearch, children }: Props) {
  const [closedOpen, setClosedOpen] = useState(false);
  const [asked, setAsked] = useState<number | null>(null);
  const oldRef = useReveal(oldOpen);
  const closedRef = useReveal(closedOpen);
  const alive = aliveParty(state);
  const closed = closedRanks(state);
  const total = old.reduce((sum, id) => sum + alive[id], 0);
  const count = formatCount(total, lang);
  return (
    <>
      {old.length > 0 && (
        <div ref={oldRef}>
          <TroopLine
            icon={line("cells")}
            label={translate(lang, "centro.old")}
            fold={{ open: oldOpen, controls: "troops-old" }}
            testId="old-fold"
            onClick={() => {
              turnFold(oldOpen, "oldTroops", onOld);
            }}
          >
            {total > 0 && (
              <span
                className="troop-line-count"
                role="img"
                aria-label={fillText(translate(lang, "centro.voice.owned"), { n: count })}
              >
                {count}
              </span>
            )}
            <Ranks ranks={ranksOf(old)} lang={lang} />
          </TroopLine>
          {oldOpen && children}
        </div>
      )}
      {closed.length > 0 && (
        <div ref={closedRef}>
          <TroopLine
            icon={line("lock")}
            label={translate(lang, "centro.closed")}
            fold={{ open: closedOpen, controls: "troops-closed" }}
            testId="closed-fold"
            onClick={() => {
              turnFold(closedOpen, "closedTroops", setClosedOpen);
            }}
          >
            <Ranks ranks={closed.map((level) => level.rank)} lang={lang} />
          </TroopLine>
          {closedOpen && (
            <ul className="troop-list" id="troops-closed">
              {closed.map((level) => (
                <ClosedLevel
                  key={level.rank}
                  {...{ level, lang, onResearch }}
                  tier={state.tier}
                  now={state.now}
                  asked={asked === level.rank}
                  onAsk={setAsked}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
