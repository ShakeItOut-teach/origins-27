import { trainingCost, trainingRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey, TroopId } from "@o27/data";
import { sendBirths, troopSheet } from "../game/centrosome";
import type { Alive } from "../game/livingTroops";
import { fillText } from "../game/researchTree";
import { formatCount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { TroopIcon } from "./icons";
import { AttackIcon, BirthTimeIcon, DefenseIcon } from "./StatIcons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly picked: boolean;
  /** Sa vie à l'écran (ADR 0107) : immobile, un battement, ou la nage de celle qu'on a choisie. */
  readonly alive: Alive;
  readonly onPick: () => void;
  readonly onOrder: (order: Order) => void;
}

/**
 * La ligne d'une cellule fille qu'on peut faire naître, en deux lignes au plus (demande du
 * propriétaire, 15/12/2026 : « garde attaque, défense et temps, coût et quantité déjà possédée »,
 * rien ne se déplie) : sa silhouette et combien on en a ; son attaque, sa défense, son temps de
 * naître ; son prix ; « +1 », qui s'ajoute à la file même si une autre naît déjà (ADR 0096). Son
 * nom et ses chiffres sont dits à voix haute. La toucher la choisit : la barre du bas fait naître
 * par lots.
 */
export function TroopLine({ state, lang, troop, picked, alive, onPick, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const sheet = troopSheet(state, troop);
  const name = t(`troop.${troop}.name`);
  const count = formatCount(state.troops[troop], lang);
  const figures = {
    attack: formatCount(sheet.attack, lang),
    defense: formatCount(sheet.defense, lang),
    time: formatDuration(sheet.birthMs, lang),
  };
  return (
    <li className={`troop-card${picked ? " is-picked" : ""}`} data-testid={`troop-row-${troop}`}>
      <button
        type="button"
        className="troop-pick"
        aria-pressed={picked}
        aria-label={fillText(t("centro.card.label"), { name, n: count })}
        data-testid={`troop-pick-${troop}`}
        onClick={onPick}
      >
        <TroopIcon id={troop} size={32} alive={alive} />
        <strong className="troop-count" data-testid={`troop-${troop}`}>
          {count}
        </strong>
      </button>
      <p className="troop-figures" aria-label={fillText(t("centro.card.stats"), figures)}>
        <span aria-hidden="true">
          <AttackIcon />
          {figures.attack}
        </span>
        <span aria-hidden="true">
          <DefenseIcon />
          {figures.defense}
        </span>
        <span aria-hidden="true">
          <BirthTimeIcon />
          {figures.time}
        </span>
      </p>
      <CostLine state={state} cost={trainingCost(troop, 1)} lang={lang} paidOnly />
      <button
        type="button"
        className="step"
        aria-label={t("action.trainSome").replace("{n}", "1").replace("{name}", name)}
        disabled={trainingRefusal(state, troop, 1) !== null}
        data-testid={`train-${troop}`}
        onClick={() => {
          sendBirths(state, troop, 1, onOrder);
        }}
      >
        {t("action.trainOne")}
      </button>
    </li>
  );
}
