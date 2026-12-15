import { maxTrainable, trainingCost, trainingRefusal } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey, TroopId } from "@o27/data";
import { birthUpkeepLine, sendBirths, troopSheet } from "../game/centrosome";
import { fillText } from "../game/researchTree";
import { formatPerHour, translate } from "../game/text";
import type { Lang } from "../game/text";
import { CostLine } from "./CostLine";
import { MissingHint } from "./MissingHint";
import { ResourceIcon, TroopIcon } from "./icons";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly troop: TroopId;
  readonly onOrder: (order: Order) => void;
}

/** Les lots qu'un toucher fait naître, en plus de « +1 » sur la carte et de « Max ». */
const LOTS = [10, 100] as const;

/** Un bouton qui fait naître un lot : éteint si le moteur le refuserait. */
function LotButton(props: {
  readonly state: PlayerState;
  readonly troop: TroopId;
  readonly count: number;
  readonly label: string;
  readonly voice: string;
  readonly testId: string;
  readonly onOrder: (order: Order) => void;
}) {
  const { state, troop, count } = props;
  return (
    <button
      type="button"
      className="step"
      aria-label={props.voice}
      disabled={count < 1 || trainingRefusal(state, troop, count) !== null}
      data-testid={props.testId}
      onClick={() => {
        sendBirths(state, troop, count, props.onOrder);
      }}
    >
      {props.label}
    </button>
  );
}

/**
 * En bas du Centrosome, collée : la cellule fille choisie, toujours une qu'on peut faire naître
 * (demande du propriétaire, 15/12/2026 : faire naître facilement). Son nom et le prix d'une ; ce
 * qu'elle mange, en pictogramme (son temps de naître est sur sa ligne) ; la famine qui viendrait
 * (ADR 0103), ce qui manque ; puis « +10 », « +100 » et « Max », sans nombre à taper. Une
 * naissance en cours ne les éteint pas : le lot s'ajoute à la file (ADR 0096) ; une file pleine
 * le dit.
 */
export function TroopBar({ state, lang, troop, onOrder }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const name = t(`troop.${troop}.name`);
  const sheet = troopSheet(state, troop);
  const cost = trainingCost(troop, 1);
  const upkeep = birthUpkeepLine(state, troop, LOTS[0], lang);
  const most = maxTrainable(state, troop);
  const full = trainingRefusal(state, troop, 1) === "busy";
  const eats = formatPerHour(sheet.eatsPerHour, lang);
  const voice = (n: number): string =>
    t("action.trainSome").replace("{n}", String(n)).replace("{name}", name);
  const lot = { state, troop, onOrder };
  return (
    <div className="troop-bar" data-testid="troop-bar">
      <p className="troop-bar-name">
        <TroopIcon id={troop} size={32} />
        <strong>{name}</strong>
        <CostLine state={state} cost={cost} lang={lang} paidOnly testId="troop-cost" />
      </p>
      <p className="troop-bar-facts" data-testid="troop-upkeep">
        <span aria-label={fillText(t("centro.bar.eats"), { n: eats })}>
          <ResourceIcon id="sugar" />
          <span aria-hidden="true">{fillText(t("centro.stat.eatsValue"), { n: eats })}</span>
        </span>
      </p>
      {upkeep.outruns && (
        <p className="troop-bar-outruns" data-testid="troop-outruns">
          {t("centro.upkeepOutruns")}
        </p>
      )}
      <MissingHint state={state} cost={cost} lang={lang} brief />
      {full && (
        <p className="troop-bar-full" data-testid="troop-bar-full">
          {fillText(t("centro.born.full"), { n: state.trainingQueue.length })}
        </p>
      )}
      <span className="troop-bar-buttons">
        {LOTS.map((count) => (
          <LotButton
            key={count}
            {...lot}
            count={count}
            label={fillText(t("centro.add"), { n: String(count) })}
            voice={voice(count)}
            testId={`train-${troop}-${String(count)}`}
          />
        ))}
        <LotButton
          {...lot}
          count={most}
          label={t("action.trainMax").replace("{n}", String(most))}
          voice={voice(most)}
          testId={`train-${troop}-max`}
        />
      </span>
    </div>
  );
}
