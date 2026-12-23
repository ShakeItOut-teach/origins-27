import { recallOrder, sortieView, strikeOrder } from "@o27/core";
import type { PlayerState, Sortie } from "@o27/core";
import type { Order } from "@o27/data";
import { marchStatus } from "../game/cutText";
import { MARCH_PHASES } from "../game/cutTrips";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

export function MarchNow(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly sortie: Sortie;
  readonly name: "place" | "deposit" | "prey" | "rival";
  readonly onOrder: (order: Order) => void;
}) {
  const { state, lang, sortie, name, onOrder } = props;
  const view = sortieView(sortie, state.now);
  return (
    <>
      <p className="sheet-building" data-testid={`${name}-status`}>
        {view.phase === "waiting"
          ? translate(lang, "versus.waiting")
          : marchStatus(lang, MARCH_PHASES[view.phase], view.returnsAt - state.now)}
      </p>
      {view.canStrike && sortie.type !== "expedition" && (
        <button
          type="button"
          className="button button-strike"
          data-testid={`${name}-strike`}
          onClick={() => {
            onOrder(strikeOrder(state, sortie));
          }}
        >
          {translate(lang, sortie.type === "raid" ? "action.strikeRaid" : "action.strike")}
        </button>
      )}
      {view.canCancel && (
        <button
          type="button"
          className="button button-quiet"
          data-testid={`${name}-cancel`}
          onClick={() => {
            onOrder(recallOrder(state, sortie));
          }}
        >
          {translate(lang, "action.cancelExpedition")}
        </button>
      )}
    </>
  );
}
