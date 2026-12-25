import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import { OnDemand } from "./OnDemand";
import type { PlayerSheet as PlayerSheetNow } from "./PlayerSheet";

const playerSheet = createPart(() => import("./PlayerSheet").then((module) => module.PlayerSheet));

export function PlayerSheet(props: ComponentProps<typeof PlayerSheetNow>) {
  return <OnDemand part={playerSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}
