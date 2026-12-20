import { partySize } from "@o27/core";
import { fightStatus } from "../game/cutText";
import type { PlayerState, PreyOffer } from "@o27/core";
import { STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { Order, PreyKind, TextKey, TroopId } from "@o27/data";
import { preyBlocked } from "../game/blocked";
import { huntFight } from "../game/targetForecast";
import { preyTarget } from "../game/partyMemory";
import { formatAmount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon, TroopIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";
import { PartyRows, useParty } from "./PartyPicker";
import { TargetForecast } from "./TargetForecast";
import { TameAction } from "./TameAction";
import type { Tame } from "./TameAction";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  /** Ce que l'on chasse : une proie de la goutte ou un prédateur de l'océan. */
  readonly target: { readonly id: string; readonly kind: PreyKind };
  readonly offer: PreyOffer;
  readonly title: string;
  /** Une phrase de présentation, s'il y en a une. */
  readonly note?: string;
  /** Une raison de refuser propre à cette cible (trop haute, par exemple). */
  readonly closed?: string | null;
  /** Apprivoiser plutôt que chasser, quand c'est possible : le texte du bouton et son ordre. */
  readonly tame?: Tame;
  /** L'ordre à envoyer pour partir avec ce groupe. */
  readonly order: (party: Readonly<Record<TroopId, number>>) => Order;
  readonly onClose: () => void;
  /** Envoie l'ordre ; faux s'il est refusé. */
  readonly onOrder: (order: Order) => boolean;
}

/** Fiche d'une chasse : le point faible, le groupe à envoyer, l'issue annoncée, un bouton. */
export function PreySheet(props: Props) {
  const { state, lang, target, offer, onClose, onOrder } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const hunt = state.hunt;
  const mine = hunt !== null && hunt.prey === target.id ? hunt : null;
  const weakness = TROOP_IDS.find((id) => STRONG_AGAINST[id] === target.kind) ?? "hunter";
  // Par défaut, tout le monde part. Le joueur peut en garder à la maison.
  const pick = useParty(state, preyTarget(target.id));
  const { party } = pick;

  const blocked = preyBlocked(state, props, lang);

  const undecided = mine !== null && !mine.cancelled && mine.outcome === null;
  const face = undecided && state.now >= mine.arrivesAt;

  return (
    <SheetFrame
      title={props.title}
      testId="prey-sheet"
      closeLabel={t("action.close")}
      onClose={onClose}
    >
      {props.note !== undefined && <p className="sheet-role">{props.note}</p>}
      <div className="costs">
        <span className="cost cost-gain">
          <ResourceIcon id="proteins" />
          {t("amount.plus").replace("{n}", formatAmount(offer.proteins, lang))}
        </span>
        <span className="cost cost-time">{formatDuration(offer.durationMs, lang)}</span>
        <span className={`cost${state.energy < offer.energy ? " is-missing" : ""}`}>
          <EnergyIcon />
          {offer.energy}
        </span>
      </div>
      <p className="sheet-role weakness">
        {t("label.weakness")} : <TroopIcon id={weakness} />
        <strong>{t(`troop.${weakness}.name`)}</strong>
      </p>

      {mine !== null ? (
        <>
          <p className="sheet-building" data-testid="prey-status">
            {fightStatus(lang, face, undecided, mine.returnsAt - state.now)}
          </p>
          {face && (
            <button
              type="button"
              className="button button-strike"
              data-testid="prey-strike"
              onClick={() => {
                onOrder({ type: "strikeHunt" });
              }}
            >
              {t("action.strike")}
            </button>
          )}
          {undecided && !face && (
            <button
              type="button"
              className="button button-quiet"
              data-testid="prey-cancel"
              onClick={() => {
                onOrder({ type: "cancelHunt" });
              }}
            >
              {t("action.cancelExpedition")}
            </button>
          )}
        </>
      ) : (
        <>
          {blocked === null && (
            <>
              <PartyRows {...pick} state={state} lang={lang} />
              <TargetForecast
                state={state}
                lang={lang}
                fight={huntFight(state, target.kind, offer.power)}
                pick={pick}
                testId="prey-chance"
              />
            </>
          )}
          {blocked !== null && (
            <p className="sheet-building" data-testid="prey-status">
              {blocked}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={blocked !== null || partySize(party) === 0}
            data-testid="prey-send"
            onClick={() => {
              pick.sent(onOrder(props.order(party)));
            }}
          >
            {t("action.hunt")}
          </button>
          {props.tame !== undefined && (
            <TameAction
              {...{ state, lang, party, blocked, onOrder }}
              tame={props.tame}
              onLeave={onClose}
            />
          )}
        </>
      )}
    </SheetFrame>
  );
}
