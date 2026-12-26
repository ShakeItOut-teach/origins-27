import { lockedSize, troopForce } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { showsDefense } from "../game/centrosomeView";
import type { Hunger } from "../game/centrosomeView";
import { centrosomeText } from "../game/centrosomeText";
import { fillText, formatCount, formatShortCount } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { LockedCount } from "./LockedCount";
import { TroopFigure } from "./TroopFigure";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hunger: Hunger | null;
}

export function TroopSummary({ state, lang, hunger }: Props) {
  const force = troopForce(state);
  if (force.count === 0 && hunger === null) return null;
  const locked = lockedSize(state);
  const free = force.count - locked;
  const say = (key: Parameters<typeof centrosomeText>[1], n: string): string =>
    fillText(centrosomeText(lang, key), { n });
  const brief = (n: number): string => formatShortCount(n, lang);
  return (
    <div className="troops-summary" data-testid="troops-summary">
      {force.count > 0 && (
        <>
          <TroopFigure
            glyph="owned"
            value={brief(free)}
            voice={say("centro.voice.count", formatCount(free, lang))}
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
      <LockedCount lang={lang} locked={locked} testId="troops-locked" />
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
  );
}
