import type { PlayerState } from "@o27/core";
import type { Order, OrganelleId } from "@o27/data";
import type { BattleNames } from "../game/battleReport";
import type { BattleReport } from "../game/reportText";
import { ownReport } from "../game/reportText";
import type { Lang } from "../game/text";
import { BattleSheet } from "./LazyBattleSheet";

export function BattleWindow(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly report: BattleReport;
  readonly names: BattleNames | undefined;
  readonly onClose: () => void;
  readonly onOrder: (order: Order) => boolean;
  readonly onOpenOrganelle: (id: OrganelleId) => void;
}) {
  const { report, names, ...rest } = props;
  const own = names === undefined ? ownReport(props.state, report) : null;
  return <BattleSheet {...rest} report={own ?? report} known={own !== null} names={names} />;
}
