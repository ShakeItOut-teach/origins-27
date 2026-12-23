import { netRate, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { upkeepLabel, upkeepPerHour } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import { fillText, formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { HelpFoldButton } from "./HelpFold";
import { ResourceIcon } from "./icons";
import { TroopFigure } from "./TroopFigure";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly picked: TroopId | null;
  readonly hasOld: boolean;
  readonly helpOpen: boolean;
  readonly onHelp: () => void;
}

export function TroopSummary({ state, lang, picked, hasOld, helpOpen, onHelp }: Props) {
  const force = troopForce(state);
  const starving = netRate(state, "sugar") < 0;
  const perHour = upkeepLabel(state, lang);
  const say = (key: Parameters<typeof translate>[1], n: string): string =>
    fillText(translate(lang, key), { n });
  const count = formatCount(force.count, lang);
  const attack = formatCount(force.attack, lang);
  const defense = formatCount(force.defense, lang);
  return (
    <>
      <div className="troops-summary" data-testid="troops-summary">
        {force.count > 0 && (
          <>
            <TroopFigure
              glyph="owned"
              value={count}
              voice={say("centro.voice.count", count)}
              testId="troops-count"
            />
            <TroopFigure
              glyph="attack"
              value={attack}
              voice={say("centro.voice.attackAll", attack)}
              testId="troops-attack"
            />
            {showsDefense(state) && (
              <TroopFigure
                glyph="defense"
                value={defense}
                voice={say("centro.voice.defenseAll", defense)}
                testId="troops-defense"
              />
            )}
          </>
        )}
        {upkeepPerHour(state) > 0 && (
          <span
            className={`troop-figure troops-upkeep${starving ? " is-missing" : ""}`}
            role="img"
            aria-label={say("centro.voice.upkeep", perHour)}
            data-testid="upkeep"
          >
            <ResourceIcon id="sugar" />
            {perHour}
          </span>
        )}
        <HelpFoldButton
          lang={lang}
          open={helpOpen}
          onToggle={onHelp}
          id="centro-help"
          gesture="foldHelpCentrosome"
          label={translate(lang, "centro.help.open")}
        />
      </div>
      <CentrosomeHelp {...{ state, lang, picked, hasOld }} id="centro-help" open={helpOpen} />
      {starving && (
        <p className="troops-starving" data-testid="starving">
          {translate(lang, "state.starving")}
        </p>
      )}
    </>
  );
}
