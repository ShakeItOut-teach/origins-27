import type { PlayerState, Report } from "@o27/core";
import type { TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import { battleFoe } from "../game/battleFoe";
import {
  battleFacing,
  battleSpoils,
  facingIcons,
  foeName,
  ownLosses,
  trainedFact,
} from "../game/battleReport";
import type { BattleNames, Spoils } from "../game/battleReport";
import { battleRules, battleWhy, whyIcons } from "../game/battleWhy";
import { factIcons, legendOf, line } from "../game/facts";
import type { FactIcon, LegendWords } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { againChoiceKept } from "../game/journal";
import { reportAgo } from "../game/reportFacts";
import { essencePaid } from "../game/essenceReport";
import { hasBattle, reportTitle } from "../game/reportText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { useLegend } from "../game/useLegend";
import { useRevenge } from "../game/useRevenge";
import { BattleFacing } from "./BattleFacing";
import { BattleFoeAt } from "./BattleFoeAt";
import { BattleWhy } from "./BattleWhy";
import { Dialog } from "./Dialog";
import { EssenceGains } from "./EssenceGains";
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

const WORDS: LegendWords = { heroCells: "legend.heroCellsGained" };

export function BattleSheet({ state, lang, report, known, names, onClose, ...actions }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const fought = hasBattle(report) ? report : null;
  const [facing] = useState(() =>
    fought === null ? null : battleFacing(lang, state, fought, names),
  );
  const fight = fought === null || facing === null ? null : { report: fought, facing };
  const won = names !== undefined || report.won;
  const legend = useLegend("legendBattle");
  const spoils = known ? battleSpoils(lang, report) : null;
  const trained = known ? trainedFact(lang, report) : null;
  const losses = known ? ownLosses(lang, report) : null;
  const essences = known ? report.essences : undefined;
  const paid = essences === undefined ? [] : essencePaid(lang, essences);
  const own = [trained, losses].filter((fact) => fact !== null);
  const foe = names === undefined ? battleFoe(state, report) : null;
  const revenge = useRevenge(state, known && actions.onOrder !== undefined ? report : null);
  const placed = names === undefined && fought?.battle.foeAt !== undefined;
  useEffect(() => {
    noteGesture("storyRead");
  }, []);
  const legendText = (key: TextKey): string =>
    t(trained !== null && key === "label.level" ? "legend.experience" : key);
  const icons = (): (FactIcon | "level")[] => [
    line(won ? "won" : "beaten"),
    ...factIcons([...(spoils?.facts ?? []), ...paid, ...own]),
    ...(fight === null
      ? []
      : [
          ...facingIcons(fight.facing),
          ...whyIcons(battleWhy(lang, state, fight.report, fight.facing.camps)),
        ]),
    ...(placed ? [line("place")] : []),
    ...(revenge === null ? [] : [line("time")]),
    ...(known && canRedo(state, report, actions) ? [line("again"), line("energy")] : []),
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
          <header className={`battle-head ${won ? "is-won" : "is-lost"}`} data-won={won}>
            {foe !== null && <FoeFace foe={foe} />}
            <div>
              <Verdict id={titleId} {...{ state, lang, report, names }} />
              <p className="battle-when">
                {names === undefined && (
                  <span className="battle-foe" data-testid="battle-foe">
                    {foeName(lang, state, report)}
                  </span>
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
            entries={legend.open ? legendOf(lang, icons(), legendText, WORDS) : []}
          >
            {legend.open &&
              fought !== null &&
              battleRules(lang, fought).map((rule) => <p key={rule}>{rule}</p>)}
          </IconLegend>
          {spoils !== null && <SpoilsView spoils={spoils} />}
          {essences !== undefined && <EssenceGains {...{ lang }} gain={essences} />}
          {trained !== null && <FactView fact={trained} testId="battle-trained" />}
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
              <BattleWhy
                lang={lang}
                state={state}
                report={fight.report}
                camps={fight.facing.camps}
              />
            </>
          )}
          {placed && (
            <BattleFoeAt lang={lang} battle={fought.battle} at={report.at} onClose={onClose} />
          )}
          {known && <StoryNext {...{ state, lang, report, revenge, onClose, ...actions }} />}
        </>
      )}
    </Dialog>
  );
}

function canRedo(state: PlayerState, report: Report, actions: StoryActions): boolean {
  const again = againChoiceKept(state, report, actions.onOrder !== undefined);
  return again !== null && again.order !== null;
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
