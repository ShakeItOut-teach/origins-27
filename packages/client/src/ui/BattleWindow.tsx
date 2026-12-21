import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import type { BattleReport } from "../game/reportText";
import { ownReport } from "../game/reportText";
import type { Lang } from "../game/text";
import { StoryReader } from "./LazyStoryReader";
import { BattleSheet } from "./OnDemandViews";

/**
 * Le combat ouvert d'ailleurs que les Récits : la carte d'un combat, le bilan du retour, le fil
 * de l'alliance. Le joueur en garde le rapport : son récit en quatre images (ADR 0144). Sinon (un
 * combat lu dans le fil, dont le butin n'est pas connu) : le rapport entier, comme avant.
 */
export function BattleWindow(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: BattleReport;
  readonly names:
    { readonly attacker: string; readonly defender: string; readonly title: string } | undefined;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenOrganelle: (id: OrganelleId) => void;
}) {
  const { state, lang, report, names, onClose } = props;
  const own = names === undefined ? ownReport(state, report) : null;
  if (own === null) {
    return (
      <BattleSheet state={state} lang={lang} report={report} names={names} onClose={onClose} />
    );
  }
  return (
    <StoryReader
      state={state}
      lang={lang}
      report={own}
      onClose={onClose}
      onOrder={props.onOrder}
      onOpenOrganelle={props.onOpenOrganelle}
    />
  );
}
