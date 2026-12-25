import type { ClosedRank, PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import type { ArmyLevel } from "../game/army";
import { strongLabel, troopSheet } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import type { PageTextKey } from "../game/centrosomeText";
import { missingText } from "../game/organelle-needs";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { PreyIcon, TroopIcon } from "./icons";
import { StatGlyph, TroopFigure } from "./TroopFigure";
import "./TroopStage.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly level: ArmyLevel;
  readonly closed: ClosedRank | null;
}

function Owned({ lang, level }: { readonly lang: Lang; readonly level: ArmyLevel }) {
  const say = (key: PageTextKey, n: number): string =>
    fillText(centrosomeText(lang, key), { n: formatCount(n, lang) });
  return (
    <p className="troop-stage-owned">
      <TroopFigure
        glyph="owned"
        value={formatShortCount(level.owned, lang)}
        voice={say("centro.voice.owned", level.owned)}
        testId="stage-owned"
      />
      {level.growing > 0 && (
        <span
          className="troop-growing"
          role="img"
          aria-label={say("centro.voice.growing", level.growing)}
          data-testid="stage-growing"
        >
          {fillText(centrosomeText(lang, "centro.lot.add"), {
            n: formatShortCount(level.growing, lang),
          })}
        </span>
      )}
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

export function TroopStage({ state, lang, level, closed }: Props) {
  const { troop } = level;
  const name =
    closed === null
      ? centrosomeText(lang, `troop.${troop}.name`)
      : fillText(centrosomeText(lang, "fact.level"), { n: closed.rank });
  return (
    <section
      className={`troop-stage${closed === null ? "" : " is-closed"}`}
      aria-label={name}
      data-testid="troop-stage"
    >
      <span className="troop-stage-figure">
        <TroopIcon id={troop} size={32} alive={closed === null ? "swim" : "still"} />
        {closed !== null && <StatGlyph name="lock" />}
      </span>
      <div className="troop-stage-words">
        <h3 className="troop-stage-name" data-long={name.length > 13 ? "" : undefined}>
          {name}
        </h3>
        {closed === null ? (
          <>
            <Owned {...{ lang, level }} />
            <Worth {...{ state, lang, troop }} />
          </>
        ) : (
          <p className="troop-stage-missing" data-testid="stage-missing">
            {missingText(lang, closed.missing)}
          </p>
        )}
      </div>
    </section>
  );
}
