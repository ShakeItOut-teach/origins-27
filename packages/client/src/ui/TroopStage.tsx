import type { ClosedRank, PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import type { ArmyLevel } from "../game/army";
import { strongLabel, troopSheet } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { openNeeds } from "../game/rankResearch";
import { readyFor } from "../game/splice";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { GoMark } from "./GoMark";
import { GrowingCount } from "./GrowingCount";
import { PreyIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import { LockedCount } from "./LockedCount";
import { MissingBuildings } from "./MissingBuildings";
import { TroopFigure } from "./TroopFigure";
import "./TroopStage.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly level: ArmyLevel;
  readonly closed: ClosedRank | null;
  readonly onSplice?: ((troop: TroopId) => void) | undefined;
}

function Owned({ lang, level }: { readonly lang: Lang; readonly level: ArmyLevel }) {
  return (
    <p className="troop-stage-owned">
      <TroopFigure
        glyph="owned"
        value={formatShortCount(level.owned, lang)}
        voice={fillText(centrosomeText(lang, "centro.voice.owned"), {
          n: formatCount(level.owned, lang),
        })}
        testId="stage-owned"
      />
      <GrowingCount lang={lang} growing={level.growing} testId="stage-growing" />
      <LockedCount lang={lang} locked={level.locked} testId="stage-locked" />
    </p>
  );
}

function Worth(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
}) {
  const { state, lang, troop } = props;
  const sheet = troopSheet(troop);
  const attack = formatCount(sheet.attack, lang);
  const defense = formatCount(sheet.defense, lang);
  const say = (key: PageTextKey, n: string): string => fillText(centrosomeText(lang, key), { n });
  return (
    <>
      <p className="troop-stage-worth">
        <TroopFigure glyph="attack" value={attack} voice={say("centro.voice.attack", attack)} />
        {showsDefense(state) && (
          <TroopFigure
            glyph="defense"
            value={defense}
            voice={say("centro.voice.defense", defense)}
          />
        )}
      </p>
      <p className="troop-stage-strong">
        {sheet.strong !== null && (
          <span data-testid={`troop-strong-${troop}`}>
            <PreyIcon kind={sheet.strong} />
            {strongLabel(sheet.strong, lang)}
          </span>
        )}
      </p>
    </>
  );
}

export function TroopStage({ state, lang, level, closed, onSplice }: Props) {
  const { troop } = level;
  const ranked = (key: PageTextKey, n: number): string =>
    fillText(centrosomeText(lang, key), { n });
  const name =
    closed === null
      ? centrosomeText(lang, `troop.${troop}.name`)
      : ranked("fact.level", closed.rank);
  return (
    <section
      className={`troop-stage${closed === null ? "" : " is-closed"}`}
      aria-label={closed === null ? name : ranked("centro.closed.voice", closed.rank)}
      data-testid="troop-stage"
    >
      <span className="troop-stage-figure">
        <TroopIcon id={troop} size={32} alive={closed === null ? "swim" : "still"} />
        {closed !== null && <LineIcon name="lock" size={24} />}
      </span>
      <div className="troop-stage-words">
        <h3 className="troop-stage-name" data-long={name.length > 13 ? "" : undefined}>
          {name}
        </h3>
        {closed === null ? (
          <>
            <Owned {...{ lang, level }} />
            <Worth {...{ state, lang, troop }} />
            {onSplice !== undefined && readyFor(state, troop) && (
              <button
                type="button"
                className="button button-small button-quiet troop-stage-splice"
                data-testid="stage-splice"
                onClick={() => {
                  onSplice(troop);
                }}
              >
                {centrosomeText(lang, "splice.link")}
                <GoMark />
              </button>
            )}
          </>
        ) : (
          <MissingBuildings lang={lang} missing={openNeeds(closed.missing, state).open} limit={2} />
        )}
      </div>
    </section>
  );
}
