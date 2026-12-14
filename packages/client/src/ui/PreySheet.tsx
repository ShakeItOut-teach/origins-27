import { foePower, partySize } from "@o27/core";
import type { PlayerState, PreyOffer } from "@o27/core";
import { BALANCE, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import type { Order, PreyKind, TextKey, TroopId } from "@o27/data";
import { preyBlocked } from "../game/blocked";
import { huntVerdict } from "../game/huntVerdict";
import { preyTarget } from "../game/partyMemory";
import { formatAmount, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";
import { EnergyIcon, ResourceIcon, TroopIcon } from "./icons";
import { SheetFrame } from "./SheetFrame";
import { PartyRows, useParty } from "./PartyPicker";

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
  readonly tame?: {
    readonly label: string;
    readonly note: string;
    readonly order: (party: Readonly<Record<TroopId, number>>) => Order;
  };
  /** L'ordre à envoyer pour partir avec ce groupe. */
  readonly order: (party: Readonly<Record<TroopId, number>>) => Order;
  readonly onClose: () => void;
  /** Envoie l'ordre ; faux s'il est refusé. */
  readonly onOrder: (order: Order) => boolean;
}

/** Le temps pendant lequel le joueur peut toucher la proie, à l'arrivée du groupe. */
const WINDOW_MS = BALANCE.hunt.strikeWindowSeconds * 1000;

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
  // Les bonus d'attaque du joueur affaiblissent ce qu'il affronte.
  const verdict = (struck: boolean): string =>
    huntVerdict(lang, party, target.kind, foePower(state, offer.power), struck);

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
          <ResourceIcon id="proteins" />+{formatAmount(offer.proteins, lang)}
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
            {face ? t("state.fighting") : undecided ? t("state.away") : t("state.returning")} ·{" "}
            {formatDuration(mine.returnsAt - state.now, lang)}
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
              <div className="chance" data-testid="prey-chance">
                <p>
                  {t("label.chance")} : <strong>{verdict(false)}</strong>
                </p>
                <p data-testid="prey-chance-there">
                  {t("label.chanceThere")} : <strong>{verdict(true)}</strong>
                </p>
                <small className="chance-sure">
                  {t("label.chanceWhen")
                    .replace("{t}", formatDuration((offer.durationMs - WINDOW_MS) / 2, lang))
                    .replace("{s}", String(BALANCE.hunt.strikeWindowSeconds))}
                </small>
              </div>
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
            <>
              <button
                type="button"
                className="button button-quiet"
                disabled={blocked !== null || partySize(party) === 0}
                data-testid="prey-tame"
                onClick={() => {
                  if (props.tame !== undefined) onOrder(props.tame.order(party));
                }}
              >
                {props.tame.label}
              </button>
              <p className="sheet-role">{props.tame.note}</p>
            </>
          )}
        </>
      )}
    </SheetFrame>
  );
}
