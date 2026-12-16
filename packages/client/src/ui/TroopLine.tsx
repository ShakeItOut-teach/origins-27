import { trainingCost } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TroopId } from "@o27/data";
import { troopSheet } from "../game/centrosome";
import { showsDefense } from "../game/centrosomeView";
import type { Alive } from "../game/livingTroops";
import { fillText } from "../game/researchTree";
import { formatCount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { TroopIcon } from "./icons";
import { TroopCost, TroopFigure } from "./TroopFigure";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  /** Combien on en a, à la maison et en sortie (`aliveParty` du moteur). */
  readonly owned: number;
  readonly picked: boolean;
  /** Sa vie à l'écran (ADR 0107) : immobile, un battement, ou la nage de celle qu'on a choisie. */
  readonly alive: Alive;
  readonly onPick: () => void;
}

/**
 * Une cellule fille du Centrosome, sur deux lignes au plus (ADR 0131) : sa silhouette, son nom et
 * combien on en a ; dessous, en signes et en chiffres, son attaque, sa défense (avec les rivaux),
 * son temps de naître et son prix. Toucher la ligne la choisit, sa fiche ne s'ouvre plus : la
 * barre du bas la fait naître.
 */
export function TroopLine({ state, lang, troop, owned: count, picked, alive, onPick }: Props) {
  const sheet = troopSheet(state, troop);
  const attack = formatCount(sheet.attack, lang);
  const defense = formatCount(sheet.defense, lang);
  const say = (key: Parameters<typeof translate>[1], n: string): string =>
    fillText(translate(lang, key), { n });
  const owned = formatCount(count, lang);
  const birth = formatDuration(sheet.birthMs, lang);
  return (
    <li className={`troop-line${picked ? " is-picked" : ""}`} data-testid={`troop-row-${troop}`}>
      <button
        type="button"
        className="troop-pick"
        aria-pressed={picked}
        data-testid={`troop-pick-${troop}`}
        onClick={onPick}
      >
        <span className="troop-line-head" data-testid={`troop-head-${troop}`}>
          <TroopIcon id={troop} size={24} alive={alive} />
          <span className="troop-line-name">{translate(lang, `troop.${troop}.name`)}</span>
          <TroopFigure
            glyph="owned"
            value={owned}
            voice={say("centro.voice.owned", owned)}
            testId={`troop-${troop}`}
          />
        </span>
        <span className="troop-line-figures" data-testid={`troop-figures-${troop}`}>
          <TroopFigure glyph="attack" value={attack} voice={say("centro.voice.attack", attack)} />
          {showsDefense(state) && (
            <TroopFigure
              glyph="defense"
              value={defense}
              voice={say("centro.voice.defense", defense)}
            />
          )}
          <TroopFigure
            glyph="birth"
            value={birth}
            voice={fillText(translate(lang, "centro.voice.birth"), { d: birth })}
          />
          <TroopCost
            state={state}
            cost={trainingCost(troop, 1)}
            lang={lang}
            testId={`troop-price-${troop}`}
          />
        </span>
      </button>
    </li>
  );
}
