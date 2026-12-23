import { MICRO, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { showsDefense } from "../game/centrosomeView";
import type { Hunger } from "../game/centrosomeView";
import { fillText, formatCount, formatShort, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { useLegend } from "../game/useLegend";
import { LegendButton } from "./IconLegend";
import { LineIcon } from "./LineIcon";
import { TroopFigure } from "./TroopFigure";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly legend: ReturnType<typeof useLegend>;
  readonly hunger: Hunger | null;
}

export function TroopSummary({ state, lang, legend, hunger }: Props) {
  const force = troopForce(state);
  const say = (key: Parameters<typeof translate>[1], n: string): string =>
    fillText(translate(lang, key), { n });
  const brief = (n: number): string => formatShort(n * MICRO, lang);
  return (
    <>
      <LegendButton
        legend={legend}
        label={translate(lang, "centro.help.open")}
        className="legend-button troops-help"
      />
      <div className="troops-summary" data-testid="troops-summary">
        {force.count > 0 && (
          <>
            <TroopFigure
              glyph="owned"
              value={brief(force.count)}
              voice={say("centro.voice.count", formatCount(force.count, lang))}
              testId="troops-count"
            />
            <TroopFigure
              glyph="attack"
              value={brief(force.attack)}
              voice={say("centro.voice.attackAll", formatCount(force.attack, lang))}
              testId="troops-attack"
            />
            {showsDefense(state) && (
              <TroopFigure
                glyph="defense"
                value={brief(force.defense)}
                voice={say("centro.voice.defenseAll", formatCount(force.defense, lang))}
                testId="troops-defense"
              />
            )}
          </>
        )}
        {hunger !== null && (
          <span
            className={`troop-figure troops-upkeep${hunger.short ? " is-missing" : ""}`}
            role="img"
            aria-label={say(
              hunger.short ? "centro.voice.famine" : "centro.voice.upkeep",
              hunger.said,
            )}
            data-testid="upkeep"
          >
            <LineIcon name={hunger.short ? "famine" : "upkeep"} size={20} />
            {hunger.text}
          </span>
        )}
      </div>
    </>
  );
}
