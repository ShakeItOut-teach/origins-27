import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import { battleFoe } from "../game/battleFoe";
import { battleFacing, battleSpoils, facingIcons, foeName, ownLosses } from "../game/battleReport";
import type { BattleNames, Spoils } from "../game/battleReport";
import { battleRules, battleWhy, whyIcons } from "../game/battleWhy";
import { factIcons, legendOf, line, sideShape } from "../game/facts";
import type { FactIcon } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { reportAgo } from "../game/reportFacts";
import { hasBattle, reportTitle } from "../game/reportText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { BattleFacing } from "./BattleFacing";
import { BattleFoeAt } from "./BattleFoeAt";
import { BattleWhy } from "./BattleWhy";
import { Dialog } from "./Dialog";
import { FactGlyph, FactView } from "./FactView";
import { FoeFace } from "./FoeFace";
import { GlyphClose } from "./GlyphClose";
import { IconLegend, LegendButton } from "./IconLegend";
import { StoryNext } from "./StoryNext";
import type { StoryActions } from "./StoryNext";
import "./BattleSheet.css";

interface Props extends StoryActions {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  readonly known: boolean;
  readonly names?: BattleNames | undefined;
  readonly onClose: () => void;
}

export function BattleSheet({ state, lang, report, known, names, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const [fight] = useState(() => {
    if (!hasBattle(report)) return null;
    const facing = battleFacing(lang, state, report, names);
    return {
      facing,
      why: battleWhy(lang, state, report, facing.camps),
      battle: report.battle,
      rules: battleRules(lang, report),
    };
  });
  const legend = useLegend("legendBattle");
  const spoils = known ? battleSpoils(lang, report) : null;
  const losses = known ? ownLosses(lang, report) : null;
  const foe = names === undefined ? battleFoe(state, report) : null;
  const placed = names === undefined && fight?.battle.foeAt !== undefined;
  useEffect(() => {
    noteGesture("storyRead");
  }, []);
  const icons = (): (FactIcon | "level")[] => [
    line(report.won ? "won" : "beaten"),
    ...(foe === null ? [] : [sideShape(foe.camp)]),
    ...factIcons([...(spoils?.facts ?? []), ...(losses === null ? [] : [losses])]),
    ...(fight === null ? [] : [...facingIcons(fight.facing), ...whyIcons(fight.why)]),
    ...(placed ? [line("place")] : []),
  ];
  return (
    <Dialog
      veilClassName="veil battle-veil"
      className="battle"
      testId="battle-sheet"
      close={{ label: t("action.close"), onClose }}
    >
      {(titleId) => (
        <>
          <header className={`battle-head ${report.won ? "is-won" : "is-lost"}`}>
            {foe !== null && <FoeFace foe={foe} />}
            <div>
              <Verdict id={titleId} {...{ state, lang, report, names }} />
              <p className="battle-when">
                {names === undefined && (
                  <span className="battle-foe">{foeName(lang, state, report)}</span>
                )}
                <FactView fact={reportAgo(lang, state, report.at)} />
              </p>
            </div>
            <LegendButton legend={legend} label={t("legend.open")} />
            <GlyphClose label={t("action.close")} onClose={onClose} />
          </header>
          <IconLegend
            legend={legend}
            label={t("legend.title")}
            entries={legend.open ? legendOf(lang, icons(), t) : []}
          >
            {fight?.rules.map((rule) => (
              <p key={rule}>{rule}</p>
            ))}
          </IconLegend>
          {spoils !== null && <SpoilsView spoils={spoils} />}
          {losses !== null && (
            <FactView className="battle-own" fact={losses} testId="battle-own-losses" />
          )}
          {fight === null ? (
            <p className="battle-unkept" data-testid="battle-unkept">
              {t("battle.unkept")}
            </p>
          ) : (
            <>
              <BattleFacing lang={lang} facing={fight.facing} />
              <BattleWhy lang={lang} why={fight.why} />
            </>
          )}
          {placed && (
            <BattleFoeAt lang={lang} battle={fight.battle} at={report.at} onClose={onClose} />
          )}
          {known && (
            <StoryNext state={state} lang={lang} report={report} onClose={onClose} {...actions} />
          )}
        </>
      )}
    </Dialog>
  );
}

function Verdict(props: {
  readonly id: string;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: Report;
  readonly names: BattleNames | undefined;
}) {
  const { lang, report, names } = props;
  if (names !== undefined) {
    const winner = report.battle?.attackerWon === true ? names.attacker : names.defender;
    return (
      <h2 id={props.id} data-testid="battle-outcome">
        <FactView
          fact={{ label: names.title, parts: [{ icon: line("won") }, { name: winner }] }}
          testId="battle-title"
        />
      </h2>
    );
  }
  return (
    <h2 id={props.id} data-testid="battle-outcome">
      <FactGlyph icon={line(report.won ? "won" : "beaten")} />
      {translate(lang, report.won ? "battle.won" : "battle.lost")}
      <span className="voice-only">{reportTitle(lang, props.state, report)}</span>
    </h2>
  );
}

function SpoilsView({ spoils }: { readonly spoils: Spoils }) {
  return (
    <div className="battle-spoils" data-testid="battle-spoils">
      {spoils.said !== null && <span>{spoils.said}</span>}
      {spoils.facts.map((fact) => (
        <FactView key={fact.label} fact={fact} />
      ))}
    </div>
  );
}
