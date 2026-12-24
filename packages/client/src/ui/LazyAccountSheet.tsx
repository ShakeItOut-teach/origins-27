import type { ComponentProps } from "react";
import { createPart } from "../game/lazyPart";
import type { AccountSheet as AccountSheetNow } from "./AccountSheet";
import { OnDemand } from "./OnDemand";

export const accountSheet = createPart(() =>
  import("./AccountSheet").then((module) => module.AccountSheet),
);

export function AccountSheet(props: ComponentProps<typeof AccountSheetNow>) {
  return <OnDemand part={accountSheet} props={props} sheet showWait onDismiss={props.onClose} />;
}
