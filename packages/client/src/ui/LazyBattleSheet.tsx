import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { BattleSheet as BattleSheetNow } from "./BattleSheet";
import { OnDemand } from "./OnDemand";

const battleSheet = createPart(() => import("./BattleSheet").then((module) => module.BattleSheet));

export function BattleSheet(props: ComponentProps<typeof BattleSheetNow>) {
  return <OnDemand part={battleSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}
